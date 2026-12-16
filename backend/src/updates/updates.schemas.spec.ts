import { feedSchema } from './updates.schemas.js';

const trainerId = '0193b6a2-7c1e-7d3a-9f00-1a2b3c4d5e6f';

describe('feedSchema', () => {
  it('reads an optional trainer account id beside the paging', () => {
    expect(feedSchema.parse({})).toEqual({ limit: 20 });
    expect(feedSchema.parse({ trainerId, limit: '5' })).toEqual({
      trainerId,
      limit: 5,
    });
  });

  it('refuses a trainer id that is not a uuid, like a Team page slug', () => {
    expect(feedSchema.safeParse({ trainerId: 'karl-burke' }).success).toBe(
      false,
    );
    expect(feedSchema.safeParse({ trainerId: '' }).success).toBe(false);
  });
});
