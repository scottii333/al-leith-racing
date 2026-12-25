import request from 'supertest';
import { profiles } from '../../src/database/schema/index.js';
import { COMMUNITY_RULES_VERSION } from '../../src/profiles/community-rules.js';
import { daysFromToday } from './dates.js';
import { onOwnDatabase } from './own-database.js';
import { as } from './pass.js';
import type { createTestApp } from './test-app.js';

export type Made = Awaited<ReturnType<typeof createTestApp>>;
export type Person = { id: string; token: string };

// What one group made, all of it through the real addresses.
export type Ids = {
  horse: string;
  slug: string;
  race: string;
  win: string;
  update: string;
  comment: string;
  reply: string;
  trainer: string;
};
export type Group = {
  trainer: Person;
  owner: Person;
  otherOwner: Person;
  ids: Ids;
  // A word in every name and text this group wrote: found in an answer, it says whose things are in it.
  mark: string;
};

const call = (made: Made) => ({
  post: async (token: string, path: string, body?: object) => {
    const res = await request(made.app.getHttpServer())
      .post(path)
      .set(as(token))
      .send(body);
    if (res.status >= 300)
      throw new Error(`POST ${path}: ${res.status} ${res.text}`);
    return res.body as { id: string; slug: string };
  },
  put: (token: string, path: string) =>
    request(made.app.getHttpServer()).put(path).set(as(token)).expect(204),
});

export async function addPerson(
  made: Made,
  token: string,
  fields: Pick<typeof profiles.$inferInsert, 'fullName' | 'role' | 'isReview'>,
): Promise<Person> {
  const [row] = await made.db
    .insert(profiles)
    .values({
      cognitoId: token,
      email: `${token}@example.com`,
      status: 'active',
      rulesAcceptedAt: new Date(),
      rulesVersion: COMMUNITY_RULES_VERSION,
      ...fields,
    })
    .returning({ id: profiles.id });
  return { id: row!.id, token };
}

export async function postUpdate(
  made: Made,
  token: string,
  body: object = {},
): Promise<string> {
  const { post } = call(made);
  const { key } = (await post(token, '/updates/uploads', {
    contentType: 'image/jpeg',
    bytes: 1000,
  })) as unknown as { key: string };
  made.storage.files.set(key, { bytes: 1000, contentType: 'image/jpeg' });
  return (await post(token, '/updates', { ...body, media: [{ key }] })).id;
}

async function makeGroup(
  made: Made,
  tag: string,
  mark: string,
  isReview: boolean,
): Promise<Group> {
  const person = (key: string, role: 'trainer' | 'owner') =>
    addPerson(made, `${tag}-${mark}-${key}`.toLowerCase(), {
      fullName: `${mark} ${key}`,
      role,
      isReview,
    });
  const trainer = await person('Trainer', 'trainer');
  const owner = await person('Owner', 'owner');
  const otherOwner = await person('Other', 'owner');
  const { post, put } = call(made);
  const horse = await post(trainer.token, '/horses', { name: `${mark} Star` });
  const race = await post(trainer.token, '/race-entries', {
    horseId: horse.id,
    raceName: `${mark} Stakes`,
    racecourse: 'Meydan',
    raceDate: daysFromToday(5),
  });
  const win = await post(trainer.token, `/horses/${horse.id}/wins`, {
    raceName: `${mark} Cup`,
    racecourse: 'Meydan',
    country: 'AE',
    raceDate: daysFromToday(-5),
  });
  const update = await postUpdate(made, trainer.token, {
    horseId: horse.id,
    description: `${mark} words`,
  });
  await put(owner.token, `/updates/${update}/like`);
  await post(owner.token, `/updates/${update}/views`);
  const comment = await post(owner.token, `/updates/${update}/comments`, {
    body: `${mark} comment`,
  });
  const reply = await post(trainer.token, `/updates/${update}/comments`, {
    body: `${mark} reply`,
    parentId: comment.id,
  });
  return {
    trainer,
    owner,
    otherOwner,
    mark,
    ids: {
      horse: horse.id,
      slug: horse.slug,
      race: race.id,
      win: win.id,
      update,
      comment: comment.id,
      reply: reply.id,
      trainer: trainer.id,
    },
  };
}

// The members and the stores' reviewers with the same things on both sides, and the system admin, who is not a
// reviewer, liking, watching, commenting and replying on both.
export type Groups = Awaited<ReturnType<typeof seedTwoGroups>>;

async function seedTwoGroups(made: Made, tag: string) {
  const Tag = tag[0]!.toUpperCase() + tag.slice(1);
  const adminMark = `${Tag}admin`;
  const admin = await addPerson(made, `${tag}-admin`, {
    fullName: `${adminMark} Person`,
    role: 'system_admin',
  });
  const members = await makeGroup(made, tag, `${Tag}member`, false);
  const reviewers = await makeGroup(made, tag, `${Tag}reviewer`, true);
  const { post, put } = call(made);
  const adminComments: string[] = [];
  for (const { ids } of [members, reviewers]) {
    await put(admin.token, `/updates/${ids.update}/like`);
    await post(admin.token, `/updates/${ids.update}/views`);
    const comments = `/updates/${ids.update}/comments`;
    const body = `${adminMark} comment`;
    adminComments.push((await post(admin.token, comments, { body })).id);
    await post(admin.token, comments, { body, parentId: ids.comment });
  }
  const [onMembers, onReviewers] = adminComments;
  return {
    members,
    reviewers,
    admin,
    adminMark,
    adminComment: { onMembers: onMembers!, onReviewers: onReviewers! },
  };
}

// The real server on a database of its own: the other files count people and updates, and these would change the numbers.
export async function startTwoGroups(tag: string) {
  const removeDatabase = await onOwnDatabase('two_groups');
  const { createTestApp: start } = await import('./test-app.js');
  const made = await start();
  return {
    made,
    groups: await seedTwoGroups(made, tag),
    stop: async () => {
      await made.app.close();
      await removeDatabase();
    },
  };
}
