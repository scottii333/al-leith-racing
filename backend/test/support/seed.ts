import type { Database } from '../../src/database/database.js';
import {
  horses,
  horseTrainers,
  profiles,
  trainers,
} from '../../src/database/schema/index.js';
import { COMMUNITY_RULES_VERSION } from '../../src/profiles/community-rules.js';

// Fake people and horses for one test file. The tag keeps each file's rows apart in the shared test database.
// Members have agreed to the current community rules, as every real member has before posting (decision 0076).
export async function seedStable(
  db: Database,
  tag: string,
  { rulesAgreed = true }: { rulesAgreed?: boolean } = {},
) {
  const Tag = tag[0]!.toUpperCase() + tag.slice(1);
  // The public Team page, kept apart from the accounts below (decision 0063).
  const [teamOne, teamTwo] = await db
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
    ...(rulesAgreed && {
      rulesAcceptedAt: new Date(),
      rulesVersion: COMMUNITY_RULES_VERSION,
    }),
    ...fields,
  });
  const [one, two, owner, admin] = await db
    .insert(profiles)
    .values([
      person('trainer-one', {
        role: 'trainer',
        fullName: `${Tag} Trainer One`,
      }),
      person('trainer-two', {
        role: 'trainer',
        fullName: `${Tag} Trainer Two`,
      }),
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
    { horseId: horseOne!.id, trainerId: one!.id },
    { horseId: horseTwo!.id, trainerId: two!.id },
  ]);
  return {
    teamOne: teamOne!,
    teamTwo: teamTwo!,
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
