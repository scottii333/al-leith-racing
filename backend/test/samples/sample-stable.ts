import type { Database } from '../../src/database/database.js';
import {
  horses,
  horseTrainers,
  profiles,
} from '../../src/database/schema/index.js';
import { COMMUNITY_RULES_VERSION } from '../../src/profiles/community-rules.js';
import { daysBefore, testId } from './steady.js';

// The made-up people of every sample; the key is also their sign-in pass.
export const PEOPLE = {
  owner: testId(1),
  trainer: testId(2),
  otherTrainer: testId(3),
  admin: testId(4),
  // Has not agreed to the community rules yet, has no photo and never signed in.
  newcomer: testId(5),
} as const;

// "Full" has every box filled and "bare" only what is required, so a sample shows both a value and a null.
export const HORSES = { full: testId(11), bare: testId(12) } as const;

export const photoKey = (folder: string, owner: string, n: number) =>
  `${folder}/${owner}/${testId(n)}.jpg`;

export async function seedSampleStable(db: Database) {
  const agreed = {
    status: 'active' as const,
    rulesAcceptedAt: daysBefore(30),
    rulesVersion: COMMUNITY_RULES_VERSION,
  };
  const person = (key: keyof typeof PEOPLE, fullName: string) => ({
    id: PEOPLE[key],
    cognitoId: key,
    email: `${key.toLowerCase()}@example.test`,
    fullName,
    createdAt: daysBefore(30),
  });
  await db.insert(profiles).values([
    {
      ...person('owner', 'Olivia Owner'),
      ...agreed,
      role: 'owner',
      photoKey: photoKey('profiles', PEOPLE.owner, 801),
    },
    {
      ...person('trainer', 'Thomas Trainer'),
      ...agreed,
      role: 'trainer',
      photoKey: photoKey('profiles', PEOPLE.trainer, 802),
    },
    { ...person('otherTrainer', 'Tara Trainer'), ...agreed, role: 'trainer' },
    {
      ...person('admin', 'Adam Admin'),
      ...agreed,
      role: 'system_admin',
      photoKey: photoKey('profiles', PEOPLE.admin, 804),
    },
    { ...person('newcomer', 'Nadia Newcomer'), role: 'owner' },
  ]);
  await db.insert(horses).values([
    {
      id: HORSES.full,
      slug: 'full-star',
      name: 'Full Star',
      bredIn: 'IRE',
      sex: 'filly',
      breed: 'Thoroughbred',
      foaledYear: 2022,
      colour: 'Bay',
      sire: 'Sample Sire',
      dam: 'Sample Dam',
      photoKey: photoKey('horses', HORSES.full, 811),
      addedBy: PEOPLE.trainer,
    },
    {
      id: HORSES.bare,
      slug: 'bare-moon',
      name: 'Bare Moon',
      addedBy: PEOPLE.trainer,
    },
  ]);
  await db.insert(horseTrainers).values([
    { horseId: HORSES.full, trainerId: PEOPLE.trainer },
    { horseId: HORSES.bare, trainerId: PEOPLE.trainer },
  ]);
}
