import { and, eq, isNotNull, ne, notInArray } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  auditLog,
  devices,
  notifications,
  profiles,
} from '../src/database/schema/index.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';
import { as } from './support/pass.js';
import {
  postUpdate,
  startTwoGroups,
  type Group,
  type Groups,
  type Made,
  type Person,
} from './support/two-groups.js';

type Item = { id: string };

// Decision 0125: the accounts made for the stores' reviewers and the members never meet. The sweep of every
// address is in review-group-addresses; here each kind of thing is checked by what it shows, counts and tells.
describe.skipIf(process.env.TEST_AS_APP_ROLE)(
  'Review accounts are a closed group (R38)',
  () => {
    let made: Made;
    let groups: Groups;
    let stop: () => Promise<void>;
    const server = () => made.app.getHttpServer() as App;

    const get = async (who: Person, path: string) =>
      (await request(server()).get(path).set(as(who.token)).expect(200))
        .body as Record<string, unknown>;
    const itemsOf = async (who: Person, path: string) =>
      (await get(who, path)).items as Item[];
    const idsOf = async (who: Person, path: string) =>
      (await itemsOf(who, path)).map((item) => item.id);
    const send = (
      who: Person,
      verb: 'post' | 'put' | 'patch' | 'delete',
      path: string,
      body?: object,
    ) => request(server())[verb](path).set(as(who.token)).send(body);
    const told = async (who: Person, kind: string) =>
      (
        await made.db
          .select({ actorId: notifications.actorId })
          .from(notifications)
          .where(
            and(
              eq(notifications.profileId, who.id),
              eq(notifications.kind, kind),
            ),
          )
      ).map((row) => row.actorId);

    beforeAll(async () => {
      ({ made, groups, stop } = await startTwoGroups('closed'));
    });
    afterAll(() => stop());

    const pair = (side: string): [Group, Group] =>
      side === 'the reviewers'
        ? [groups.reviewers, groups.members]
        : [groups.members, groups.reviewers];

    describe.each(['the reviewers', 'the members'])('%s', (side) => {
      let own: Group;
      let other: Group;
      beforeAll(() => {
        [own, other] = pair(side);
      });

      it('see the updates, horses, races and trainers of their own group only', async () => {
        const lists = [
          ['/updates?limit=50', own.ids.update, other.ids.update],
          ['/horses', own.ids.horse, other.ids.horse],
          ['/race-entries?limit=50', own.ids.race, other.ids.race],
          ['/trainer-accounts', own.trainer.id, other.trainer.id],
        ] as const;
        for (const [path, mine, theirs] of lists) {
          const ids = await idsOf(own.owner, path);
          expect(ids).toContain(mine);
          expect(ids).not.toContain(theirs);
        }
      });

      it('open their own things, and get "not found" for the other group\'s', async () => {
        const pages = (ids: Group['ids']) => [
          `/updates/${ids.update}`,
          `/horses/${ids.slug}`,
          `/horses/${ids.slug}/wins`,
          `/race-entries/${ids.race}`,
          `/updates/${ids.update}/likes`,
          `/updates/${ids.update}/comments`,
          `/updates/${ids.update}/comments/${ids.comment}/replies`,
        ];
        for (const path of pages(own.ids)) await get(own.owner, path);
        for (const path of pages(other.ids))
          await request(server())
            .get(path)
            .set(as(own.owner.token))
            .expect(404);
      });

      it('cannot like, watch, comment on, answer or report anything of the other group, and nothing is saved', async () => {
        const before = await get(other.owner, `/updates/${other.ids.update}`);
        const update = `/updates/${other.ids.update}`;
        const body = 'Any words';
        await send(own.owner, 'put', `${update}/like`).expect(404);
        await send(own.owner, 'post', `${update}/views`).expect(404);
        await send(own.owner, 'post', `${update}/comments`, { body }).expect(
          404,
        );
        await send(own.owner, 'post', `/updates/${own.ids.update}/comments`, {
          body,
          parentId: other.ids.comment,
        }).expect(404);
        for (const [kind, id] of [
          ['update', other.ids.update],
          ['comment', other.ids.reply],
          ['member', other.trainer.id],
        ])
          await send(own.owner, 'post', '/reports', {
            kind,
            id,
            reason: 'spam',
          }).expect(404);
        expect(await get(other.owner, `/updates/${other.ids.update}`)).toEqual(
          before,
        );
      });

      it('do not get a higher number of unseen updates when the other group posts', async () => {
        const count = async () =>
          (await get(own.otherOwner, '/updates/unseen-count')).count as number;
        await send(own.otherOwner, 'post', '/updates/seen').expect(204);
        await postUpdate(made, other.trainer.token);
        expect(await count()).toBe(0);
        await postUpdate(made, own.trainer.token);
        expect(await count()).toBe(1);
      });

      it('are not told about an update, a horse, a race, a like, a comment or a reply of the other group, and are told about their own', async () => {
        for (const kind of ['newPost', 'horseAdded', 'raceAdded']) {
          expect(await told(own.owner, kind)).toContain(own.trainer.id);
          expect(await told(own.owner, kind)).not.toContain(other.trainer.id);
        }
        for (const kind of ['postLiked', 'newComment']) {
          expect(await told(own.trainer, kind)).toContain(own.owner.id);
          expect(await told(own.trainer, kind)).not.toContain(other.owner.id);
        }
        expect(await told(own.owner, 'newReply')).toContain(own.trainer.id);
      });

      it('get a push only for what their own group does', async () => {
        const phone = async (who: Person) => {
          const pushToken = `${who.id}-${side.length}`;
          await made.db
            .insert(devices)
            .values({ profileId: who.id, pushToken, platform: 'ios' });
          return () => made.push.pushesTo(pushToken).length;
        };
        await made.pushService.flush();
        const [mine, theirs, admins] = [
          await phone(own.otherOwner),
          await phone(other.otherOwner),
          await phone(groups.admin),
        ];
        await send(own.trainer, 'post', '/horses', {
          name: `${own.mark} Moon`,
        }).expect(201);
        await made.pushService.flush();
        expect(mine()).toBe(1);
        expect(theirs()).toBe(0);
        // The system admin is a member, so a reviewer's horse makes no sound there either.
        expect(admins()).toBe(side === 'the members' ? 1 : 0);
        await made.db.delete(devices).where(isNotNull(devices.profileId));
      });

      it('may use a horse name the other group has, and are refused one of their own group', async () => {
        const name = 'Closed Shared Name';
        const { body } = await send(own.trainer, 'post', '/horses', {
          name,
        }).expect(201);
        const made = body as { id: string; slug: string };
        expect(made.slug).toBe(
          side === 'the reviewers'
            ? 'closed-shared-name-r1'
            : 'closed-shared-name',
        );
        await send(own.trainer, 'post', '/horses', { name }).expect(409);
        const renamed = await send(own.trainer, 'patch', `/horses/${made.id}`, {
          name: 'Closed Second Name',
        }).expect(200);
        expect((renamed.body as { slug: string }).slug).toBe(
          side === 'the reviewers'
            ? 'closed-second-name-r1'
            : 'closed-second-name',
        );
        await send(own.trainer, 'patch', `/horses/${made.id}`, { name }).expect(
          200,
        );
      });
    });

    describe('the system admin', () => {
      it('sees both groups, with everything counted', async () => {
        const { admin, members, reviewers } = groups;
        for (const path of [
          '/updates?limit=50',
          '/horses',
          '/trainer-accounts',
        ])
          expect(await idsOf(admin, path)).toEqual(
            expect.arrayContaining(
              [members, reviewers].map(({ ids }) =>
                path === '/horses'
                  ? ids.horse
                  : path === '/trainer-accounts'
                    ? ids.trainer
                    : ids.update,
              ),
            ),
          );
        for (const { ids } of [members, reviewers])
          expect(await get(admin, `/updates/${ids.update}`)).toMatchObject({
            likeCount: 2,
            commentCount: 4,
          });
      });

      it('is seen by the members and never by the reviewers: likes, "Seen by", comments, replies and their numbers', async () => {
        const { admin, members, reviewers, adminComment } = groups;
        const seen = async (group: Group) => {
          const update = `/updates/${group.ids.update}`;
          const comments = await itemsOf(group.owner, `${update}/comments`);
          const { likeCount, commentCount } = await get(group.owner, update);
          return {
            likers: await idsOf(group.owner, `${update}/likes`),
            viewers: await idsOf(group.trainer, `${update}/views`),
            comments: comments.map((item) => item.id),
            replyCount: (comments[0] as unknown as { replyCount: number })
              .replyCount,
            replies: await itemsOf(
              group.owner,
              `${update}/comments/${group.ids.comment}/replies`,
            ).then((replies) => replies.length),
            likeCount,
            commentCount,
          };
        };
        expect(await seen(members)).toEqual({
          likers: [admin.id, members.owner.id],
          viewers: [admin.id, members.owner.id],
          comments: [members.ids.comment, adminComment.onMembers],
          replyCount: 2,
          replies: 2,
          likeCount: 2,
          commentCount: 4,
        });
        expect(await seen(reviewers)).toEqual({
          likers: [reviewers.owner.id],
          viewers: [reviewers.owner.id],
          comments: [reviewers.ids.comment],
          replyCount: 1,
          replies: 1,
          likeCount: 1,
          commentCount: 2,
        });
      });

      it('writes a comment a reviewer cannot answer, change, remove or report', async () => {
        const { reviewers, adminComment } = groups;
        const comments = `/updates/${reviewers.ids.update}/comments`;
        const own = `${comments}/${adminComment.onReviewers}`;
        const { owner } = reviewers;
        await send(owner, 'post', comments, {
          body: 'Any words',
          parentId: adminComment.onReviewers,
        }).expect(404);
        await request(server())
          .get(`${own}/replies`)
          .set(as(owner.token))
          .expect(404);
        await send(owner, 'patch', own, { body: 'Any words' }).expect(404);
        await send(owner, 'delete', own).expect(404);
        await send(owner, 'post', '/reports', {
          kind: 'comment',
          id: adminComment.onReviewers,
          reason: 'spam',
        }).expect(404);
      });

      it('finds a report by a reviewer in Reports, but only a report by a member rings the bell', async () => {
        const { admin, members, reviewers } = groups;
        for (const { owner, ids } of [members, reviewers]) {
          const { body } = await send(owner, 'post', '/reports', {
            kind: 'update',
            id: ids.update,
            reason: 'spam',
          }).expect(201);
          expect(await idsOf(admin, '/reports')).toContain((body as Item).id);
        }
        const from = await told(admin, 'newReport');
        expect(from).toContain(members.owner.id);
        expect(from).not.toContain(reviewers.owner.id);
      });

      it('can hide what a reviewer posted', async () => {
        const { admin, reviewers } = groups;
        const id = await postUpdate(made, reviewers.trainer.token);
        await send(admin, 'delete', `/updates/${id}`).expect(204);
        expect(await idsOf(reviewers.owner, '/updates')).not.toContain(id);
      });
    });

    it('tells both groups about public news, and names nobody to the reviewers', async () => {
      const { admin, members, reviewers } = groups;
      await send(admin, 'post', '/race-days', {
        raceDate: daysFromToday(30),
        venue: 'meydan',
        races: [
          {
            number: 1,
            breed: 'thoroughbred',
            raceClass: 'maiden',
            ages: { minAge: 3, andUp: true },
            metres: 1200,
            surface: 'dirt',
          },
        ],
      }).expect(201);
      const s = await seedStable(made.db, 'closednews');
      await send(admin, 'post', '/admin/content/wins', {
        horseId: s.publicHorse.id,
        trainerIds: [s.teamOne.id],
        raceDate: daysFromToday(-10),
        country: 'uae',
        grade: 'G3',
        winningTime: '1:12.90',
        odds: '12/1',
        raceNameEn: 'Closed News Stakes',
        racecourseEn: 'Meydan',
        categoryEn: 'Group 3 · UAE',
        distanceEn: '1,200m',
        reportEn: 'Won over 1,200m on dirt.',
      }).expect(201);
      const news = async (who: Person) => {
        const lines = (await itemsOf(
          who,
          '/notifications?limit=50',
        )) as unknown as { kind: string; actor: Item | null }[];
        return ['newWin', 'raceDay'].map(
          (kind) => lines.find((line) => line.kind === kind)!.actor?.id ?? null,
        );
      };
      expect(await news(members.owner)).toEqual([admin.id, admin.id]);
      expect(await news(reviewers.owner)).toEqual([null, null]);
    });

    // This file has its own database, so these are all the notifications the tests above wrote.
    it('has not one notification from one group to the other in the database, public news aside', async () => {
      const reader = alias(profiles, 'reader');
      const actor = alias(profiles, 'actor');
      const crossed = await made.db
        .select({ kind: notifications.kind })
        .from(notifications)
        .innerJoin(reader, eq(reader.id, notifications.profileId))
        .innerJoin(actor, eq(actor.id, notifications.actorId))
        .where(
          and(
            ne(reader.isReview, actor.isReview),
            notInArray(notifications.kind, ['newWin', 'raceDay']),
          ),
        );
      expect(crossed).toEqual([]);
    });

    describe('the mark', () => {
      const invite = (who: Person, body: object) =>
        send(who, 'post', '/members', { fullName: 'Rita Reviewer', ...body });

      it('is given by the system admin at the invite, kept in the admin record and shown only to them', async () => {
        const { admin } = groups;
        const email = 'closed-invited@example.com';
        const res = await invite(admin, {
          role: 'owner',
          email,
          isReview: true,
        }).expect(201);
        const { id } = res.body as Item;
        expect(res.body).toMatchObject({ isReview: true, role: 'owner' });
        expect(await get(admin, `/members/${id}`)).toMatchObject({
          isReview: true,
        });
        const [record] = await made.db
          .select({ details: auditLog.details })
          .from(auditLog)
          .where(and(eq(auditLog.targetId, id), eq(auditLog.action, 'invite')));
        expect(record!.details).toEqual({ role: 'owner', account: 'review' });
        const entries = (await itemsOf(admin, '/audit-log?limit=50')) as {
          id: string;
          targetId?: string;
          details?: object;
        }[];
        expect(entries.find((entry) => entry.targetId === id)!.details).toEqual(
          {
            role: 'owner',
            account: 'review',
          },
        );
        const [saved] = await made.db
          .select()
          .from(profiles)
          .where(eq(profiles.id, id));
        const me = await get({ id, token: saved!.cognitoId }, '/me');
        expect(me).not.toHaveProperty('isReview');
        // The new account starts inside the closed group.
        const reviewer = { id, token: saved!.cognitoId };
        expect(await idsOf(reviewer, '/horses')).toContain(
          groups.reviewers.ids.horse,
        );
        expect(await idsOf(reviewer, '/horses')).not.toContain(
          groups.members.ids.horse,
        );
      });

      it('stays when the invite is sent again, and through the first sign-in', async () => {
        const { admin } = groups;
        const [person] = await made.db
          .insert(profiles)
          .values({
            cognitoId: 'closed-again',
            email: 'closed-again@example.com',
            fullName: 'Rosa Reviewer',
            role: 'trainer',
            isReview: true,
          })
          .returning();
        const { id, cognitoId: token } = person!;
        await send(admin, 'post', `/members/${id}/invite`).expect(204);
        expect(made.accounts.invited).toContain('closed-again@example.com');
        const [record] = (await itemsOf(
          admin,
          '/audit-log?limit=1&show=invites',
        )) as { targetId?: string; details?: object }[];
        expect(record).toMatchObject({
          targetId: id,
          details: { role: 'trainer', account: 'review', kind: 'again' },
        });
        await get({ id, token }, '/me');
        expect(await get(admin, `/members/${id}`)).toMatchObject({
          status: 'active',
          isReview: true,
        });
      });

      it('is off when an invite does not say, as from an older app', async () => {
        const res = await invite(groups.admin, {
          role: 'trainer',
          email: 'closed-plain@example.com',
        }).expect(201);
        expect(res.body).toMatchObject({ isReview: false });
        const list = (await itemsOf(groups.admin, '/members')) as {
          id: string;
          isReview?: boolean;
        }[];
        const markOf = (id: string) => list.find((m) => m.id === id)?.isReview;
        expect(markOf(groups.members.owner.id)).toBe(false);
        expect(markOf(groups.reviewers.owner.id)).toBe(true);
      });

      it('cannot be asked for by anyone else, and no address changes it', async () => {
        for (const who of [groups.members.owner, groups.reviewers.trainer])
          await invite(who, {
            role: 'owner',
            email: 'closed-own@example.com',
            isReview: false,
          }).expect(403);
        const { reviewers, admin } = groups;
        const { id } = reviewers.otherOwner;
        await send(admin, 'patch', `/members/${id}/name`, {
          fullName: 'Rana Renamed',
          isReview: false,
        }).expect(200);
        expect(await get(admin, `/members/${id}`)).toMatchObject({
          fullName: 'Rana Renamed',
          isReview: true,
        });
      });
    });
  },
);
