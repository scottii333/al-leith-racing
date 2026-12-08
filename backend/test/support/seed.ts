import type { Database } from '../../src/database/database.js';
import {
  horses,
  horseTrainers,
  profiles,
  trainers,
} from '../../src/database/schema/index.js';

// Fake people and horses for one test file. The tag keeps each file's rows apart in the shared test database.
export async function seedStable(db: Database, tag: string) {
  const Tag = tag[0]!.toUpperCase() + tag.slice(1);
  const [trainerOne, trainerTwo] = await db
    .insert(trainers)
    .values([
      {
        slug: `${tag}-trainer-one`,
        fullName: `${Tag} Trainer One`,
        country: 'uae',
        teamOrder: 1,
      },
      {
        slug: `${tag}-trainer-two`,
        fullName: `${Tag} Trainer Two`,
        country: 'uk',
        teamOrder: 2,
      },
    ])
    .returning();
  const person = (
    key: string,
    fields: Partial<typeof profiles.$inferInsert> = {},
  ) => ({
    cognitoId: `${tag}-${key}`,
    email: `${tag}-${key}@example.com`,
    fullName: `${Tag} ${key}`,
    role: 'owner' as const,
    status: 'active' as const,
    ...fields,
  });
  const [one, two, owner, admin] = await db
    .insert(profiles)
    .values([
      person('trainer-one', { role: 'trainer', trainerId: trainerOne!.id }),
      person('trainer-two', { role: 'trainer', trainerId: trainerTwo!.id }),
      person('owner'),
      person('admin', { role: 'system_admin' }),
      person('removed', { status: 'removed' }),
      person('user', { role: 'user' }),
    ])
    .returning();
  const [horseOne, horseTwo] = await db
    .insert(horses)
    .values([
      { slug: `${tag}-star`, name: `${Tag} Star`, addedBy: one!.id },
      { slug: `${tag}-moon`, name: `${Tag} Moon`, addedBy: two!.id },
    ])
    .returning();
  await db.insert(horseTrainers).values([
    { horseId: horseOne!.id, trainerId: trainerOne!.id },
    { horseId: horseTwo!.id, trainerId: trainerTwo!.id },
  ]);
  return {
    trainerOne: trainerOne!,
    trainerTwo: trainerTwo!,
    horseOne: horseOne!,
    horseTwo: horseTwo!,
    accounts: { one: one!, two: two!, owner: owner!, admin: admin! },
    // The sign-in pass for each person, as the test stand-in for Cognito reads it.
    token: {
      one: `${tag}-trainer-one`,
      two: `${tag}-trainer-two`,
      owner: `${tag}-owner`,
      admin: `${tag}-admin`,
      removed: `${tag}-removed`,
      user: `${tag}-user`,
    },
  };
}
