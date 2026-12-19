import {
  createTrainerSchema,
  editTrainerSchema,
  orderTrainersSchema,
  trainerHorsesSchema,
} from './trainers-admin.schemas.js';

const trainer = (fields: Record<string, unknown> = {}) => ({
  fullName: 'Karl Burke',
  fullNameAr: 'كارل بيرك',
  country: 'uk',
  ...fields,
});
const ID = '0193a1f2-6c1e-7a3b-8d11-2f6b7c9e0a41';

describe('A trainer written by the admin (content-api.md, section 6)', () => {
  it('takes the two names and the country, and leaves the rest empty', () => {
    const parsed = createTrainerSchema.parse(trainer());
    expect(parsed.fullName).toBe('Karl Burke');
    expect(parsed.knownFor).toBeUndefined();
    expect(parsed.bioEn).toBeUndefined();
  });

  it('reads a null box as empty, but refuses a blank one', () => {
    expect(
      createTrainerSchema.parse(trainer({ knownFor: null, bioEn: null })),
    ).toMatchObject({ knownFor: undefined, bioEn: undefined });
    for (const blank of ['', '   '])
      expect(
        createTrainerSchema.safeParse(trainer({ knownFor: blank })).success,
      ).toBe(false);
  });

  it('keeps the name in its own script and refuses initials', () => {
    const refused = [
      { fullName: 'كارل بيرك' },
      { fullNameAr: 'Karl Burke' },
      { fullName: 'K Burke' },
      { fullName: 'Karl B.' },
      { fullName: 'K' },
    ];
    for (const fields of refused)
      expect(createTrainerSchema.safeParse(trainer(fields)).success).toBe(
        false,
      );
  });

  it("accepts a name with an apostrophe or a hyphen, as in Aidan O'Brien", () => {
    expect(
      createTrainerSchema.safeParse(trainer({ fullName: "Aidan O'Brien" }))
        .success,
    ).toBe(true);
    expect(
      createTrainerSchema.safeParse(
        trainer({ fullName: 'Marie-Claire Dupont' }),
      ).success,
    ).toBe(true);
  });

  it('allows a horse name for "known for" and refuses other characters', () => {
    expect(
      createTrainerSchema.safeParse(trainer({ knownFor: "Ma'rib Star-2" }))
        .success,
    ).toBe(false);
    expect(
      createTrainerSchema.safeParse(trainer({ knownFor: "St. Leger's Pride" }))
        .success,
    ).toBe(true);
    expect(
      createTrainerSchema.safeParse(trainer({ knownFor: 'x'.repeat(31) }))
        .success,
    ).toBe(false);
  });

  it('keeps each pair in both languages or in neither (R16)', () => {
    expect(
      createTrainerSchema.safeParse(trainer({ bioEn: 'Trains in Yorkshire.' }))
        .success,
    ).toBe(false);
    expect(
      createTrainerSchema.safeParse(trainer({ bioAr: 'يدرّب في يوركشاير.' }))
        .success,
    ).toBe(false);
    expect(
      createTrainerSchema.safeParse(
        trainer({ bioEn: 'Trains in Yorkshire.', bioAr: 'يدرّب في يوركشاير.' }),
      ).success,
    ).toBe(true);
    expect(
      createTrainerSchema.safeParse(trainer({ photoAltEn: 'A trainer' }))
        .success,
    ).toBe(false);
  });

  it('puts English in English boxes and Arabic in Arabic boxes', () => {
    expect(
      createTrainerSchema.safeParse(trainer({ bioEn: 'يدرّب', bioAr: 'يدرّب' }))
        .success,
    ).toBe(false);
    expect(
      createTrainerSchema.safeParse(
        trainer({ bioEn: 'Trains', bioAr: 'Trains' }),
      ).success,
    ).toBe(false);
  });

  it('stops at the limits of the database', () => {
    const long = (n: number, c = 'a') => c.repeat(n);
    expect(
      createTrainerSchema.safeParse(
        trainer({ bioEn: long(241), bioAr: long(241, 'ب') }),
      ).success,
    ).toBe(false);
    expect(
      createTrainerSchema.safeParse(
        trainer({ bioEn: long(240), bioAr: long(240, 'ب') }),
      ).success,
    ).toBe(true);
    expect(
      createTrainerSchema.safeParse(
        trainer({ photoAltEn: long(301), photoAltAr: long(301, 'ب') }),
      ).success,
    ).toBe(false);
  });

  it('refuses hidden direction characters, control characters, tags and links', () => {
    for (const bio of [
      'Trains\u202Efast',
      'Trains\u0007fast',
      'Trains <b>fast</b>',
      'See www.example.com',
    ])
      expect(
        createTrainerSchema.safeParse(trainer({ bioEn: bio, bioAr: 'يدرّب' }))
          .success,
      ).toBe(false);
  });

  it('refuses a key it does not know, so nothing is saved by accident', () => {
    for (const extra of [
      'slug',
      'position',
      'version',
      'hidden',
      'photoKey',
      'id',
    ])
      expect(
        createTrainerSchema.safeParse(trainer({ [extra]: 'x' })).success,
      ).toBe(false);
  });

  it('refuses an unknown country', () => {
    expect(
      createTrainerSchema.safeParse(trainer({ country: 'morocco' })).success,
    ).toBe(false);
  });
});

describe("Editing, ordering and a trainer's horses", () => {
  it('needs the version the admin saw, and nothing else new', () => {
    expect(editTrainerSchema.safeParse(trainer()).success).toBe(false);
    expect(
      editTrainerSchema.safeParse(trainer({ expectedVersion: 3 })).success,
    ).toBe(true);
    expect(
      editTrainerSchema.safeParse(trainer({ expectedVersion: 0 })).success,
    ).toBe(false);
    expect(
      editTrainerSchema.safeParse(trainer({ expectedVersion: 1.5 })).success,
    ).toBe(false);
  });

  it('takes a country and each trainer once', () => {
    expect(
      orderTrainersSchema.safeParse({ country: 'uk', ids: [ID] }).success,
    ).toBe(true);
    expect(
      orderTrainersSchema.safeParse({ country: 'uk', ids: [ID, ID] }).success,
    ).toBe(false);
    expect(
      orderTrainersSchema.safeParse({ country: 'uk', ids: ['x'] }).success,
    ).toBe(false);
    expect(
      orderTrainersSchema.safeParse({ country: 'spain', ids: [] }).success,
    ).toBe(false);
    expect(
      orderTrainersSchema.safeParse({ country: 'uk', ids: [], extra: 1 })
        .success,
    ).toBe(false);
  });

  it('takes at most 60 horses, each once, with the version', () => {
    const ids = (n: number) =>
      Array.from(
        { length: n },
        (_, i) => `0193a1f2-6c1e-7a3b-8d11-${String(i).padStart(12, '0')}`,
      );
    expect(
      trainerHorsesSchema.safeParse({ horseIds: ids(60), expectedVersion: 1 })
        .success,
    ).toBe(true);
    expect(
      trainerHorsesSchema.safeParse({ horseIds: ids(61), expectedVersion: 1 })
        .success,
    ).toBe(false);
    expect(
      trainerHorsesSchema.safeParse({ horseIds: [ID, ID], expectedVersion: 1 })
        .success,
    ).toBe(false);
    expect(trainerHorsesSchema.safeParse({ horseIds: [] }).success).toBe(false);
  });
});
