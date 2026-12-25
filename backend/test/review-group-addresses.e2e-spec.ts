import request from 'supertest';
import type { App } from 'supertest/types.js';
import { notifications } from '../src/database/schema/index.js';
import { eq } from 'drizzle-orm';
import { daysFromToday } from './support/dates.js';
import { as } from './support/pass.js';
import {
  startTwoGroups,
  type Group,
  type Groups,
  type Ids,
  type Made,
} from './support/two-groups.js';

// Decision 0125: every address of the server is asked by both groups here, found from the server itself. An address
// added later fails until it keeps the groups apart, or until its body or its reason is written below.
const NOBODY = '00000000-0000-4000-8000-000000000000';

const race = (horseId: string) => ({
  horseId,
  raceName: 'Any Stakes',
  racecourse: 'Meydan',
  raceDate: daysFromToday(20),
});
const win = {
  raceName: 'Any Cup',
  racecourse: 'Meydan',
  country: 'AE',
  raceDate: daysFromToday(-20),
};
const photo = { contentType: 'image/jpeg', bytes: 1000 };

type All = Ids & { notification: string };

// What a write sends when its address names something: good enough to pass the checks, so the answer is about the id.
const BODIES: Record<string, (own: All) => object> = {
  'PATCH /horses/{id}': () => ({ name: 'Any Name' }),
  'POST /horses/{id}/photo/upload': () => photo,
  'PUT /horses/{id}/photo': (own) => ({
    key: `horses/${own.horse}/${NOBODY}.jpg`,
  }),
  'POST /horses/{id}/wins': () => win,
  'PATCH /horse-wins/{id}': () => win,
  'PATCH /race-entries/{id}': (own) => race(own.horse),
  'PATCH /updates/{id}': () => ({
    horseId: null,
    feeling: null,
    description: 'Any words',
    media: [{ id: NOBODY }],
  }),
  'POST /updates/{updateId}/comments': () => ({ body: 'Any words' }),
  'PATCH /updates/{updateId}/comments/{id}': () => ({ body: 'Any words' }),
};

// Writes whose address names nothing. One that takes an id in its body is asked in NAMED_INSIDE; the others say why not.
const NAMES_NOTHING: Record<string, string> = {
  'POST /horses': 'adds your own; the name rule is in review-group',
  'POST /race-entries': 'NAMED_INSIDE',
  'POST /reports': 'NAMED_INSIDE',
  'POST /updates': 'NAMED_INSIDE',
  'POST /updates/uploads': 'only your own folder',
  'POST /updates/seen': 'only your own account',
  'POST /notifications/read-all': 'only your own notifications',
  'POST /me/community-rules': 'only your own account',
  'POST /me/photo/upload': 'only your own folder',
  'PUT /me/photo': 'only your own account',
  'DELETE /me/photo': 'only your own account',
  'DELETE /me': 'only your own account',
  'POST /devices': 'only this phone',
  'POST /devices/unregister': 'only this phone',
  'POST /members': 'the system admin only',
  'POST /race-days': 'the system admin only',
};

type Inside = [
  string,
  'trainer' | 'owner',
  (own: Ids, id: Ids) => [string, object?],
];

// Ids inside a body or after a question mark.
const NAMED_INSIDE: Inside[] = [
  ['POST a race', 'trainer', (_, id) => ['/race-entries', race(id.horse)]],
  [
    'PATCH a race',
    'trainer',
    (own, id) => [`/race-entries/${own.race}`, race(id.horse)],
  ],
  [
    'POST a report of an update',
    'owner',
    (_, id) => ['/reports', { kind: 'update', id: id.update, reason: 'spam' }],
  ],
  [
    'POST a report of a comment',
    'owner',
    (_, id) => ['/reports', { kind: 'comment', id: id.reply, reason: 'spam' }],
  ],
  [
    'POST a report of a member',
    'owner',
    (_, id) => ['/reports', { kind: 'member', id: id.trainer, reason: 'spam' }],
  ],
  [
    'POST a reply',
    'owner',
    (own, id) => [
      `/updates/${own.update}/comments`,
      { body: 'Any words', parentId: id.comment },
    ],
  ],
  ['GET a feed', 'owner', (_, id) => [`/updates?trainerId=${id.trainer}`]],
  ['GET races', 'owner', (_, id) => [`/race-entries?trainerId=${id.trainer}`]],
  [
    'GET trainers',
    'owner',
    (_, id) => [`/trainer-accounts?after=${id.trainer}`],
  ],
];

const unknown: All = {
  horse: NOBODY,
  slug: 'no-such-horse',
  race: NOBODY,
  win: NOBODY,
  update: NOBODY,
  comment: NOBODY,
  reply: NOBODY,
  trainer: NOBODY,
  notification: NOBODY,
};

// Whose id each open part of an address is.
const PARTS: [RegExp, (ids: All) => string[]][] = [
  [
    /^\/updates\/\{updateId\}\/comments\/\{/,
    (ids) => [ids.update, ids.comment],
  ],
  [/^\/updates\/\{/, (ids) => [ids.update]],
  [/^\/horses\/\{slug\}/, (ids) => [ids.slug]],
  [/^\/horses\/\{id\}/, (ids) => [ids.horse]],
  [/^\/horse-wins\/\{id\}/, (ids) => [ids.win]],
  [/^\/race-entries\/\{id\}/, (ids) => [ids.race]],
  [/^\/notifications\/\{id\}/, (ids) => [ids.notification]],
  [/^\/members\/\{id\}/, (ids) => [ids.trainer]],
  // Made by the system admin only, for everyone.
  [/^\/(race-days|reports|admin)\//, () => [NOBODY, NOBODY]],
];

function fill(path: string, ids: All): string {
  const parts = PARTS.find(([pattern]) => pattern.test(path))?.[1](ids);
  if (!parts) throw new Error(`Say in PARTS whose ids ${path} takes`);
  return path.replace(/\{\w+\}/g, () => parts.shift()!);
}

describe.skipIf(process.env.TEST_AS_APP_ROLE)(
  'Every address keeps the two groups apart (R38)',
  () => {
    let made: Made;
    let groups: Groups;
    let stop: () => Promise<void>;
    let addresses: { verb: string; path: string }[];

    const ask = async (
      token: string,
      verb: string,
      path: string,
      body?: object,
    ) => {
      const agent = request(made.app.getHttpServer() as App);
      const send = agent[verb.toLowerCase() as 'get'](path).set(as(token));
      const res = await (body ? send.send(body) : send);
      return { status: res.status, body: res.body as unknown, text: res.text };
    };
    const withNotification = async (group: Group): Promise<All> => {
      const [row] = await made.db
        .select({ id: notifications.id })
        .from(notifications)
        .where(eq(notifications.profileId, group.trainer.id))
        .limit(1);
      return { ...group.ids, notification: row!.id };
    };
    // Each group with the other one; for the reviewers the system admin's name is the other group's too.
    const sides = () => {
      const { members, reviewers, adminMark } = groups;
      return [
        { own: members, other: reviewers, hidden: [reviewers.mark] },
        { own: reviewers, other: members, hidden: [members.mark, adminMark] },
      ];
    };

    beforeAll(async () => {
      ({ made, groups, stop } = await startTwoGroups('sweep'));
      // Public news in both lists of notifications, so the sweep reads whose name it carries.
      await request(made.app.getHttpServer() as App)
        .post('/race-days')
        .set(as(groups.admin.token))
        .send({
          raceDate: daysFromToday(41),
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
        })
        .expect(201);
      const { body } = await request(made.app.getHttpServer() as App).get(
        '/docs-json',
      );
      const { paths } = body as { paths: Record<string, object> };
      addresses = Object.entries(paths).flatMap(([path, verbs]) =>
        Object.keys(verbs).map((verb) => ({ verb: verb.toUpperCase(), path })),
      );
    });
    afterAll(() => stop());

    it('names nothing of the other group in any answer', async () => {
      const reads = addresses.filter(({ verb }) => verb === 'GET');
      expect(reads.length).toBeGreaterThan(20);
      const leaks: string[] = [];
      let answered = 0;
      for (const { own, other, hidden } of sides()) {
        const traces = [
          ...hidden,
          other.trainer.id,
          other.owner.id,
          ...Object.values(other.ids),
        ];
        const ids = await withNotification(own);
        for (const { path } of reads)
          for (const { token } of [own.trainer, own.owner]) {
            const full = path.includes('{') ? fill(path, ids) : path;
            const res = await ask(token, 'GET', full);
            if (res.status === 200) answered++;
            const found = traces.filter((trace) => res.text.includes(trace));
            if (found.length > 0)
              leaks.push(`GET ${path} to ${token}: ${found}`);
          }
      }
      expect(leaks).toEqual([]);
      // Proof that the answers were real lists and pages, not refusals.
      expect(answered).toBeGreaterThan(40);
    });

    it('answers an id of the other group exactly like one that does not exist', async () => {
      const wrong: string[] = [];
      for (const { own, other } of sides()) {
        const ownIds = await withNotification(own);
        const otherIds = await withNotification(other);
        for (const { verb, path } of addresses.filter((a) =>
          a.path.includes('{'),
        )) {
          const body = BODIES[`${verb} ${path}`]?.(ownIds);
          for (const { token } of [own.trainer, own.owner]) {
            const theirs = await ask(token, verb, fill(path, otherIds), body);
            const nobodys = await ask(token, verb, fill(path, unknown), body);
            // 400 means the body was refused first, so nothing about the id was proven: add the address to BODIES.
            if (
              ![403, 404].includes(theirs.status) ||
              theirs.text !== nobodys.text
            )
              wrong.push(
                `${verb} ${path} by ${token}: ${theirs.status} ${theirs.text}`,
              );
          }
        }
      }
      expect(wrong).toEqual([]);
    });

    it.each(NAMED_INSIDE)(
      'does the same for an id inside: %s',
      async (name, role, sent) => {
        const verb = name.split(' ')[0]!;
        for (const { own, other } of sides()) {
          const { token } = own[role];
          const theirs = await ask(token, verb, ...sent(own.ids, other.ids));
          const nobodys = await ask(token, verb, ...sent(own.ids, unknown));
          expect(theirs).toEqual(nobodys);
          expect(theirs.status).toBe(verb === 'GET' ? 200 : 404);
        }
      },
    );

    it('has thought about every write whose address names nothing', () => {
      const open = addresses
        .filter(
          ({ verb, path }) =>
            verb !== 'GET' &&
            !path.includes('{') &&
            // The public content: the system admin only, and shown to everyone.
            !path.startsWith('/admin/content'),
        )
        .map(({ verb, path }) => `${verb} ${path}`);
      expect(open.sort()).toEqual(Object.keys(NAMES_NOTHING).sort());
    });
  },
);
