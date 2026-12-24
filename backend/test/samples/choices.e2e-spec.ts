import { Client } from 'pg';
import { MEMBER_ROLES } from '../../src/auth/member.js';
import { createTrainerSchema } from '../../src/content/trainers/trainers-admin.schemas.js';
import { createWinSchema } from '../../src/content/wins/content-wins.schemas.js';
import { accountStatus } from '../../src/database/schema/index.js';
import { horseWinSchema } from '../../src/horse-wins/horse-wins.schemas.js';
import { createHorseSchema } from '../../src/horses/horses.schemas.js';
import { COMMUNITY_RULES_VERSION } from '../../src/profiles/community-rules.js';
import { inviteSchema } from '../../src/profiles/profiles.schemas.js';
import {
  closeReportSchema,
  createReportSchema,
} from '../../src/reports/reports.schemas.js';
import { createUpdateSchema } from '../../src/updates/updates.schemas.js';

type Box = { options?: string[]; unwrap?: () => unknown; in?: unknown };

// The words a box takes, whether the box may be empty or not.
function wordsOf(box: unknown): string[] {
  const { options, unwrap, in: inner } = box as Box;
  if (options) return options;
  return wordsOf(unwrap ? unwrap.call(box) : inner);
}

// Kinds the server only ever sends are listed in the database alone, as a check on their column.
async function wordsOfCheck(database: Client, name: string) {
  const { rows } = await database.query<{ rule: string }>(
    'select pg_get_constraintdef(oid) as rule from pg_constraint where conname = $1',
    [name],
  );
  return [...rows[0]!.rule.matchAll(/'(\w+)'::text/g)].map(([, word]) => word);
}

describe('samples: choices', () => {
  it("matches the saved lists of the server's own words", async () => {
    const database = new Client({ connectionString: process.env.DATABASE_URL });
    await database.connect();
    const update = createUpdateSchema.shape;
    const horse = createHorseSchema.shape;
    const horseWin = horseWinSchema.shape;
    const report = createReportSchema.shape;
    const publicWin = createWinSchema.shape;
    const choices = {
      roles: [...MEMBER_ROLES],
      invitedRoles: wordsOf(inviteSchema.shape.role),
      accountStatuses: accountStatus.enumValues,
      feelings: wordsOf(update.feeling),
      horseSexes: wordsOf(horse.sex),
      horseBreeds: wordsOf(horse.breed),
      horseCountries: wordsOf(horse.bredIn),
      horseWinCountries: wordsOf(horseWin.country),
      horseWinLevels: wordsOf(horseWin.level),
      horseWinSurfaces: wordsOf(horseWin.surface),
      reportKinds: wordsOf(report.kind),
      reportReasons: wordsOf(report.reason),
      reportActions: wordsOf(closeReportSchema.shape.action),
      publicTrainerCountries: wordsOf(createTrainerSchema.shape.country),
      publicWinCountries: wordsOf(publicWin.country),
      publicWinGrades: wordsOf(publicWin.grade),
      publicWinSurfaces: wordsOf(publicWin.surface),
      notificationKinds: await wordsOfCheck(
        database,
        'notifications_kind_target',
      ),
      adminRecordActions: await wordsOfCheck(database, 'audit_log_action'),
      communityRulesVersion: COMMUNITY_RULES_VERSION,
    };
    await database.end();
    await expect(`${JSON.stringify(choices, null, 2)}\n`).toMatchFileSnapshot(
      '../../samples/choices.json',
    );
  });
});
