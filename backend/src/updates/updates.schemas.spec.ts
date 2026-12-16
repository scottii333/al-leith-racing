import {
  feedSchema,
  likersPageSchema,
  writeLikesCursor,
} from './updates.schemas.js';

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

describe('likersPageSchema', () => {
  it('reads back the cursor the last page wrote', () => {
    const likedAt = new Date('2026-12-16T09:30:00.123Z');
    const after = writeLikesCursor(likedAt, trainerId);
    expect(likersPageSchema.parse({ after, limit: '2' })).toEqual({
      limit: 2,
      after: { at: '2026-12-16T09:30:00.123Z', id: trainerId },
    });
    expect(likersPageSchema.parse({})).toEqual({ limit: 20 });
  });

  it('refuses a cursor that is not a time and an account id, so the database never sees it', () => {
    for (const after of [
      trainerId,
      '2026-12-16T09:30:00.123Z',
      `2026-13-16T09:30:00.123Z_${trainerId}`,
      `2026-12-16_${trainerId}`,
      `2026-12-16T09:30:00.123Z_${trainerId}_extra`,
      `2026-12-16T09:30:00.123Z_karl-burke`,
    ])
      expect(likersPageSchema.safeParse({ after }).success).toBe(false);
    expect(likersPageSchema.safeParse({ limit: '51' }).success).toBe(false);
  });
});
