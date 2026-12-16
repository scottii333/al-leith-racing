import { feedQuery, trainerUpdatesQuery } from '@/lib/api/updates';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const TRAINER = '01900000-0000-7000-8000-00000000000c';

describe('feedQuery', () => {
  it('saves the feed under the signed-in person, so nobody else sees that copy', () => {
    expect(feedQuery({ role: 'owner', userId: 'u-1' })).toEqual({
      key: ['updates', 'u-1'],
      on: true,
    });
    expect(feedQuery({ role: 'trainer', userId: 'u-2' }).key).toEqual(['updates', 'u-2']);
  });

  it('does not ask while nobody is signed in', () => {
    expect(feedQuery(undefined).on).toBe(false);
  });
});

describe('trainerUpdatesQuery', () => {
  it("saves one trainer's updates under the person who asks and that trainer", () => {
    expect(trainerUpdatesQuery({ role: 'owner', userId: 'u-1' }, TRAINER)).toEqual({
      key: ['updates', 'u-1', 'trainer', TRAINER],
      id: TRAINER,
      on: true,
    });
  });

  it('does not ask for a link that is not an account id, or while nobody is signed in', () => {
    expect(trainerUpdatesQuery({ role: 'owner', userId: 'u-1' }, 'burke').on).toBe(false);
    expect(trainerUpdatesQuery({ role: 'owner', userId: 'u-1' }, [TRAINER]).on).toBe(false);
    expect(trainerUpdatesQuery(undefined, TRAINER).on).toBe(false);
  });
});
