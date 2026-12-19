import {
  closeReportSchema,
  createReportSchema,
  readReportsCursor,
  reportsPageSchema,
} from './reports.schemas.js';

const id = '0193b6a2-7c1e-7d3a-9f00-1a2b3c4d5e6f';

describe('createReportSchema', () => {
  it('reads a report with a known reason and an optional, trimmed explanation', () => {
    expect(
      createReportSchema.parse({ kind: 'update', id, reason: 'spam' }),
    ).toEqual({
      kind: 'update',
      id,
      reason: 'spam',
    });
    expect(
      createReportSchema.parse({
        kind: 'comment',
        id,
        reason: 'abuse',
        details: '  Rude words  ',
      }),
    ).toEqual({ kind: 'comment', id, reason: 'abuse', details: 'Rude words' });
    // An empty box counts as no explanation.
    expect(
      createReportSchema.parse({
        kind: 'member',
        id,
        reason: 'false',
        details: '   ',
      }),
    ).toEqual({ kind: 'member', id, reason: 'false' });
  });

  it('refuses a NUL, a hidden text-direction switch and a lone half character in the explanation', () => {
    for (const details of ['a\u0000b', 'a\u202eb', 'a\ud83dz']) {
      expect(
        createReportSchema.safeParse({
          kind: 'update',
          id,
          reason: 'spam',
          details,
        }).success,
      ).toBe(false);
    }
    expect(
      createReportSchema.safeParse({
        kind: 'update',
        id,
        reason: 'spam',
        details: 'Two lines\nof words',
      }).success,
    ).toBe(true);
  });

  it('needs an explanation for "Something else"', () => {
    expect(
      createReportSchema.safeParse({ kind: 'update', id, reason: 'other' })
        .success,
    ).toBe(false);
    expect(
      createReportSchema.safeParse({
        kind: 'update',
        id,
        reason: 'other',
        details: '  ',
      }).success,
    ).toBe(false);
    expect(
      createReportSchema.safeParse({
        kind: 'update',
        id,
        reason: 'other',
        details: 'Wrong horse',
      }).success,
    ).toBe(true);
  });

  it('refuses more than 500 letters, an unknown kind or reason, and an id that is not a uuid', () => {
    const ok = { kind: 'update', id, reason: 'spam' };
    expect(
      createReportSchema.safeParse({ ...ok, details: 'x'.repeat(500) }).success,
    ).toBe(true);
    expect(
      createReportSchema.safeParse({ ...ok, details: 'x'.repeat(501) }).success,
    ).toBe(false);
    expect(createReportSchema.safeParse({ ...ok, kind: 'horse' }).success).toBe(
      false,
    );
    expect(
      createReportSchema.safeParse({ ...ok, reason: 'boring' }).success,
    ).toBe(false);
    expect(
      createReportSchema.safeParse({ ...ok, id: 'karl-burke' }).success,
    ).toBe(false);
  });
});

describe('closeReportSchema', () => {
  it('takes only Remove content, Remove access or No action', () => {
    for (const action of ['remove_content', 'remove_access', 'no_action'])
      expect(closeReportSchema.parse({ action })).toEqual({ action });
    expect(closeReportSchema.safeParse({ action: 'delete' }).success).toBe(
      false,
    );
    expect(closeReportSchema.safeParse({}).success).toBe(false);
  });
});

describe('reportsPageSchema and readReportsCursor', () => {
  it('reads which part of the list the cursor is in, and refuses anything else', () => {
    expect(reportsPageSchema.parse({})).toEqual({ limit: 20 });
    expect(readReportsCursor(`open_${id}`)).toEqual({ state: 'open', id });
    expect(readReportsCursor(`closed_${id}`)).toEqual({ state: 'closed', id });
    expect(readReportsCursor(undefined)).toBeUndefined();
    for (const after of [id, `hidden_${id}`, 'open_karl-burke', `open_${id}x`])
      expect(reportsPageSchema.safeParse({ after }).success).toBe(false);
  });
});
