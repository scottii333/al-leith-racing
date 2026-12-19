import { readAccount } from '@/lib/api/members';
import { readComment } from '@/lib/api/comments';
import { addHorseWithId, readHorse, toStableHorse } from '@/lib/api/horses';
import { readLiker } from '@/lib/api/likers';
import { readServerNotice } from '@/lib/api/notifications';
import { readTrainerAccount } from '@/lib/api/trainer-accounts';
import { readViewer } from '@/lib/api/update-views';
import { readUpdate } from '@/lib/api/updates';
import { sessionFromProfile } from '@/lib/auth/profile';
import { horsePhoto } from '@/lib/data/stable-horses';
import { personOf } from '@/lib/person';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ID = '01900000-0000-7000-8000-000000000001';
const OTHER = '01900000-0000-7000-8000-000000000002';
const URL = 'https://cdn.example.com/people/p1.jpg?sig=1';
const SEEN = '2026-12-16T09:30:00.000Z';

describe('photo links in our API answers', () => {
  it('reads a horse photo and each trainer photo', () => {
    const horse = readHorse({
      id: ID,
      slug: 'sample-star',
      name: 'Sample Star',
      photoUrl: URL,
      trainers: [{ id: OTHER, fullName: 'Karl Burke', photoUrl: URL }],
    });
    expect(horse?.photoUrl).toBe(URL);
    expect(horse?.trainers[0]?.photoUrl).toBe(URL);
  });

  it('keeps old answers working when the field is missing, null, or not secure', () => {
    for (const photoUrl of [undefined, null, '', 'http://cdn.example.com/p.jpg', 12]) {
      const horse = readHorse({
        id: ID,
        slug: 'a',
        name: 'A',
        photoUrl,
        trainers: [{ id: OTHER, fullName: 'Karl', photoUrl }],
      });
      expect(horse?.photoUrl).toBeUndefined();
      expect(horse?.trainers[0]?.photoUrl).toBeUndefined();
    }
  });

  it('passes the horse photo on to the horse cards and puts it before a win photo', () => {
    const horse = readHorse({ id: ID, slug: 'a', name: 'A', photoUrl: URL, trainers: [] });
    if (!horse) throw new Error('missing');
    const card = toStableHorse(horse);
    expect(card.photoUrl).toBe(URL);
    expect(horsePhoto(card)).toEqual({
      uri: URL,
      cacheKey: 'https://cdn.example.com/people/p1.jpg',
    });
    expect(horsePhoto({ ...card, photoUrl: undefined })).toBeUndefined();
  });

  it('reads the account, trainer account, update trainer, comment author, liker and viewer', () => {
    const person = { id: ID, fullName: 'Karl Burke', photoUrl: URL };
    expect(readAccount({ ...person, role: 'trainer', status: 'active' })?.photoUrl).toBe(URL);
    expect(readTrainerAccount(person)?.photoUrl).toBe(URL);
    const update = readUpdate({
      id: ID,
      createdAt: SEEN,
      trainer: person,
      media: [],
    });
    expect(update?.trainer.photoUrl).toBe(URL);
    const comment = readComment({ id: ID, author: person, body: 'Nice', createdAt: SEEN });
    expect(comment?.author.photoUrl).toBe(URL);
    expect(readLiker({ ...person, role: 'owner' })?.photoUrl).toBe(URL);
    expect(readViewer({ ...person, lastSeenAt: SEEN })?.photoUrl).toBe(URL);
  });

  it('has no photo for any of them when the field is missing', () => {
    const person = { id: ID, fullName: 'Karl Burke' };
    expect(readAccount({ ...person, role: 'trainer', status: 'active' })?.photoUrl).toBeUndefined();
    expect(readTrainerAccount(person)?.photoUrl).toBeUndefined();
    expect(readLiker({ ...person, role: 'owner' })?.photoUrl).toBeUndefined();
    expect(readViewer({ ...person, lastSeenAt: SEEN })?.photoUrl).toBeUndefined();
  });

  it('reads the actor photo of a notification', () => {
    const notice = readServerNotice({
      id: 'n1',
      kind: 'newReply',
      readAt: null,
      actor: { fullName: 'Khadija', photoUrl: URL },
    });
    expect(notice?.actorPhotoUrl).toBe(URL);
  });

  it('puts the signed-in photo in the session and the person', () => {
    const result = sessionFromProfile({
      id: 'u1',
      role: 'owner',
      fullName: 'Khadija',
      status: 'active',
      photoUrl: URL,
    });
    if (result.kind !== 'member') throw new Error('no access');
    expect(result.session.photoUrl).toBe(URL);
    expect(personOf(result.session)?.photoUrl).toBe(URL);
  });
});

describe('addHorseWithId', () => {
  it('gives the new horse id so a chosen photo can follow', async () => {
    const call = jest
      .fn()
      .mockResolvedValue({ ok: true, data: { id: ID, slug: 'a', name: 'A', trainers: [] } });
    await expect(addHorseWithId({ name: 'A' }, call)).resolves.toEqual({ result: 'added', id: ID });
  });

  it('gives no id when it was not added', async () => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem: 'conflict' });
    await expect(addHorseWithId({ name: 'A' }, call)).resolves.toEqual({ result: 'duplicate' });
  });
});
