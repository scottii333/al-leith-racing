import { ApiFailure, type ApiAnswer, type ApiProblem, type ApiRequest } from '@/lib/api/client';
import {
  loadTrainerAccounts,
  readTrainerAccount,
  readTrainerAccountList,
  trainerAccountsQuery,
} from '@/lib/api/trainer-accounts';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ID = '01900000-0000-7000-8000-00000000000c';
const row = { id: ID, fullName: 'Karl Burke' };

const yes = (data: unknown): ApiAnswer => ({ ok: true, data });
const no = (problem: ApiProblem): ApiAnswer => ({ ok: false, problem });
const server = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

describe('readTrainerAccount', () => {
  it('reads a trainer account by its id and full name', () => {
    expect(readTrainerAccount(row)).toEqual({ id: ID, name: 'Karl Burke' });
  });

  it.each([
    ['a Team page key', { ...row, id: 'burke' }],
    ['no id', { fullName: 'Karl Burke' }],
    ['no name', { id: ID, fullName: '  ' }],
    ['not an object', 'Karl Burke'],
  ])('drops a trainer with %s', (_, value) => {
    expect(readTrainerAccount(value)).toBeUndefined();
  });
});

describe('readTrainerAccountList', () => {
  it('drops the bad rows and keeps the rest, in the order sent', () => {
    const other = { id: '01900000-0000-7000-8000-00000000000d', fullName: 'Antonio Cintra' };
    expect(readTrainerAccountList({ items: [other, { id: 'bad' }, row] })).toEqual([
      { id: other.id, name: 'Antonio Cintra' },
      { id: ID, name: 'Karl Burke' },
    ]);
  });

  it('is nothing when the answer is not a list', () => {
    expect(readTrainerAccountList([row])).toBeUndefined();
    expect(readTrainerAccountList(null)).toBeUndefined();
  });
});

describe('loadTrainerAccounts', () => {
  it('asks our server for the trainer accounts', async () => {
    const call = server(yes({ items: [row] }));
    await expect(loadTrainerAccounts(call)).resolves.toEqual([{ id: ID, name: 'Karl Burke' }]);
    expect(call).toHaveBeenCalledWith('/trainer-accounts');
  });

  it('says why when our API refuses or cannot be reached', async () => {
    await expect(loadTrainerAccounts(server(no('refused')))).rejects.toEqual(
      new ApiFailure('refused'),
    );
    await expect(loadTrainerAccounts(server(no('network')))).rejects.toEqual(
      new ApiFailure('network'),
    );
  });

  it('treats an answer of the wrong shape as a server problem', async () => {
    await expect(loadTrainerAccounts(server(yes('not a list')))).rejects.toMatchObject({
      problem: 'unavailable',
    });
  });
});

describe('trainerAccountsQuery', () => {
  it('saves the list under the owner or admin who asked (decision 0067)', () => {
    expect(trainerAccountsQuery({ role: 'owner', userId: 'owner-1' })).toEqual({
      key: ['trainer-accounts', 'owner-1'],
      on: true,
    });
    expect(trainerAccountsQuery({ role: 'system_admin', userId: 'admin-1' }).on).toBe(true);
  });

  it('never asks as a trainer, who sees no other trainer (R3), or while signed out', () => {
    expect(trainerAccountsQuery({ role: 'trainer', userId: 'trainer-1' })).toEqual({
      key: ['trainer-accounts', undefined],
      on: false,
    });
    expect(trainerAccountsQuery(undefined).on).toBe(false);
  });
});
