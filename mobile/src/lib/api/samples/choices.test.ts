import { TRAINER_COUNTRIES } from '@/lib/api/admin-content-trainers';
import { REPORTED_KINDS } from '@/lib/api/admin-record-read';
import { REPORT_ACTIONS } from '@/lib/api/admin-reports-read';
import { ACCOUNT_ROLES, readAccount } from '@/lib/api/members';
import { REPORT_REASONS } from '@/lib/api/reports';
import { BRED_IN, CONTENT_COUNTRIES, GRADES, SURFACES, WIN_COUNTRIES } from '@/lib/content/types';
import { BRED_IN_CHOICES, BREED_CHOICES, SEX_CHOICES } from '@/lib/data/horse-input';
import {
  WIN_COUNTRIES as OWN_WIN_COUNTRIES,
  WIN_LEVELS,
  WIN_SURFACES,
} from '@/lib/data/horse-win-input';
import { FEELINGS } from '@/lib/data/update-feelings';

import choices from '../../../../../backend/samples/choices.json';

import { sampleId } from './sample-book';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

/** A word our server sends and the app does not know is dropped in silence, and one it does not take is refused. */
describe("the app's choices are our server's own", () => {
  it.each([
    ['roles', ACCOUNT_ROLES, choices.roles],
    ['feelings', FEELINGS, choices.feelings],
    ['sexes of a horse', SEX_CHOICES, choices.horseSexes],
    ['breeds of a horse', BREED_CHOICES, choices.horseBreeds],
    ['countries of a horse', BRED_IN_CHOICES, choices.horseCountries],
    ['countries of a public horse', BRED_IN, choices.horseCountries],
    ["countries of a horse's own win", OWN_WIN_COUNTRIES, choices.horseWinCountries],
    ["levels of a horse's own win", WIN_LEVELS, choices.horseWinLevels],
    ["surfaces of a horse's own win", WIN_SURFACES, choices.horseWinSurfaces],
    ['kinds of a report', REPORTED_KINDS, choices.reportKinds],
    ['reasons of a report', REPORT_REASONS, choices.reportReasons],
    ['decisions on a report', REPORT_ACTIONS, choices.reportActions],
    ['countries of a trainer', CONTENT_COUNTRIES, choices.publicTrainerCountries],
    ['countries of a trainer, for the admin', TRAINER_COUNTRIES, choices.publicTrainerCountries],
    ['countries of a win', WIN_COUNTRIES, choices.publicWinCountries],
    ['grades of a win', GRADES, choices.publicWinGrades],
    ['surfaces of a win', SURFACES, choices.publicWinSurfaces],
  ])('%s', (_name, ours, theirs) => {
    expect([...ours].sort()).toEqual([...theirs].sort());
  });

  it.each(choices.accountStatuses)('reads an account that is %s', (status) => {
    const account = { id: sampleId(1), fullName: 'Olivia Owner', role: 'owner', status };
    expect(readAccount(account)?.status).toBe(status);
  });
});
