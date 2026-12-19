import {
  createCommentSchema,
  editCommentSchema,
  editUpdateSchema,
  feedSchema,
  createUpdateSchema,
  likersPageSchema,
  viewersPageSchema,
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

describe('editUpdateSchema', () => {
  const photo = `updates/${trainerId}/${trainerId}.jpg`;
  const whole = { horseId: null, feeling: null, description: null };
  const parse = (change: object) =>
    editUpdateSchema.safeParse({
      ...whole,
      media: [{ id: trainerId }],
      ...change,
    });

  it('takes the whole record: kept files by id, new files by key', () => {
    const res = parse({
      description: '  Gallop  ',
      media: [{ id: trainerId }, { key: photo, seconds: 9 }],
    });
    expect(res.success && res.data.description).toBe('Gallop');
    expect(res.success && res.data.media).toHaveLength(2);
  });

  it('turns blank words into none and needs every field present', () => {
    const blank = parse({ description: '   ' });
    expect(blank.success && blank.data.description).toBeNull();
    const { feeling: _, ...missing } = whole;
    expect(
      editUpdateSchema.safeParse({ ...missing, media: [{ id: trainerId }] })
        .success,
    ).toBe(false);
  });

  it('refuses no files, more than five, a file named both ways and unknown words', () => {
    expect(parse({ media: [] }).success).toBe(false);
    expect(parse({ media: Array(6).fill({ id: trainerId }) }).success).toBe(
      false,
    );
    expect(parse({ media: [{ id: trainerId, key: photo }] }).success).toBe(
      false,
    );
    expect(parse({ media: [{ key: 'updates/x/y.jpg' }] }).success).toBe(false);
    expect(parse({ feeling: 'angry' }).success).toBe(false);
    expect(parse({ description: 'x'.repeat(2201) }).success).toBe(false);
    expect(parse({ horseId: 'star' }).success).toBe(false);
  });
});

describe('comment schemas (decision 0086)', () => {
  it('takes an optional parent id beside the trimmed words', () => {
    expect(createCommentSchema.parse({ body: ' Hi ' })).toEqual({ body: 'Hi' });
    expect(
      createCommentSchema.parse({ body: 'Hi', parentId: trainerId }),
    ).toEqual({ body: 'Hi', parentId: trainerId });
  });

  it('refuses a parent id that is not a uuid, and the same words as comments', () => {
    expect(
      createCommentSchema.safeParse({ body: 'Hi', parentId: 'abc' }).success,
    ).toBe(false);
    expect(createCommentSchema.safeParse({ body: '   ' }).success).toBe(false);
    expect(
      createCommentSchema.safeParse({ body: 'x'.repeat(501) }).success,
    ).toBe(false);
  });

  it('never lets an edit carry a parent id', () => {
    expect(
      editCommentSchema.parse({ body: 'Hi', parentId: trainerId }),
    ).toEqual({ body: 'Hi' });
  });
});

describe('safe text in comments and update words', () => {
  it('keeps new lines but refuses NUL, other controls and direction overrides', () => {
    expect(createCommentSchema.parse({ body: ' a\nb ' }).body).toBe('a\nb');
    for (const body of ['a\u0000b', 'a\u0007b', 'a\u202eb'])
      expect(createCommentSchema.safeParse({ body }).success).toBe(false);
    expect(editCommentSchema.safeParse({ body: 'a\u0000' }).success).toBe(
      false,
    );
  });

  it('turns blank words into none and refuses a NUL in them', () => {
    const media = [{ key: `updates/${trainerId}/${trainerId}.jpg` }];
    expect(
      createUpdateSchema.safeParse({ description: 'a\u0000', media }).success,
    ).toBe(false);
    expect(
      createUpdateSchema.parse({ description: '   ', media }).description,
    ).toBeUndefined();
  });
});

describe('client id of a post', () => {
  it('is optional so an older phone still works, and must be a uuid', () => {
    expect(createCommentSchema.parse({ body: 'a' })).toEqual({ body: 'a' });
    expect(
      createCommentSchema.parse({ body: 'a', clientId: trainerId }),
    ).toEqual({ body: 'a', clientId: trainerId });
    expect(
      createCommentSchema.safeParse({ body: 'a', clientId: 'x' }).success,
    ).toBe(false);
  });
});

describe('viewersPageSchema', () => {
  it('holds up to 50 people by default and never more than the shared cap', () => {
    expect(viewersPageSchema.parse({})).toEqual({ limit: 50 });
    expect(viewersPageSchema.safeParse({ limit: '51' }).success).toBe(false);
  });
});
