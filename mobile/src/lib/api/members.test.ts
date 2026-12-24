import { ApiFailure, type ApiAnswer, type ApiProblem, type ApiRequest } from '@/lib/api/client';
import {
  accountIdOf,
  loadMember,
  loadMembers,
  membersQuery,
  readAccount,
  readAccountList,
} from '@/lib/api/members';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ID = '01900000-0000-7000-8000-00000000000c';
const row = {
  id: ID,
  fullName: 'Karl Burke',
  email: 'appdev+trainer@example.com',
  role: 'trainer',
  status: 'invited',
  createdAt: '2026-12-15T10:00:00.000Z',
};

const yes = (data: unknown): ApiAnswer => ({ ok: true, data });
const no = (problem: ApiProblem): ApiAnswer => ({ ok: false, problem });
const server = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

describe('accountIdOf', () => {
  it('takes only an id of the shape our server makes', () => {
    expect(accountIdOf(ID)).toBe(ID);
    expect(accountIdOf('me')).toBeUndefined();
    expect(accountIdOf('burke')).toBeUndefined();
    expect(accountIdOf(`${ID}/name`)).toBeUndefined();
    expect(accountIdOf('../members')).toBeUndefined();
    expect(accountIdOf([ID])).toBeUndefined();
    expect(accountIdOf(undefined)).toBeUndefined();
  });

  it('follows the same rule as our server, version and variant digits included', () => {
    expect(accountIdOf('019b2f6e-8c1a-7d3e-9f40-2a6b8c0d1e2f')).toBe(
      '019b2f6e-8c1a-7d3e-9f40-2a6b8c0d1e2f',
    );
    expect(accountIdOf('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')).toBeUndefined();
    expect(accountIdOf('019b2f6e-8c1a-0d3e-9f40-2a6b8c0d1e2f')).toBeUndefined();
    expect(accountIdOf('019b2f6e-8c1a-7d3e-cf40-2a6b8c0d1e2f')).toBeUndefined();
    expect(accountIdOf('00000000-0000-0000-0000-000000000000')).toBeDefined();
  });
});

describe('readAccount', () => {
  it('keeps the id, full name, email, role and status, and nothing else', () => {
    expect(readAccount(row)).toEqual({
      id: ID,
      fullName: 'Karl Burke',
      email: 'appdev+trainer@example.com',
      role: 'trainer',
      status: 'invited',
    });
  });

  it('knows a review account only when our server says so', () => {
    expect(readAccount({ ...row, isReview: true })).toMatchObject({ isReview: true });
    for (const isReview of [false, undefined, 'true', 1])
      expect(readAccount({ ...row, isReview })).not.toHaveProperty('isReview');
  });

  it('reads an account without an email', () => {
    expect(readAccount({ ...row, email: null })).toMatchObject({ email: undefined });
  });

  it.each([
    ['no id', { ...row, id: undefined }],
    ['an id that is not one', { ...row, id: 'burke' }],
    ['a blank name', { ...row, fullName: '  ' }],
    ['an unknown role', { ...row, role: 'boss' }],
    ['the "user" role, which has no access', { ...row, role: 'user' }],
    ['an unknown status', { ...row, status: 'paused' }],
    ['not an object', 'Karl Burke'],
  ])('drops a row with %s', (_why, value) => {
    expect(readAccount(value)).toBeUndefined();
  });
});

describe('readAccountList', () => {
  it('keeps the good rows when one is bad', () => {
    expect(readAccountList({ items: [row, { id: 'x' }] })).toHaveLength(1);
  });

  it('gives nothing when the answer is not a list', () => {
    expect(readAccountList([row])).toBeUndefined();
    expect(readAccountList({ items: 'all' })).toBeUndefined();
  });
});

describe('loadMembers', () => {
  it('asks our server for every account', async () => {
    const call = server(yes({ items: [row] }));
    await expect(loadMembers(call)).resolves.toHaveLength(1);
    expect(call).toHaveBeenCalledWith('/members');
  });

  it('passes on why our server gave nothing', async () => {
    await expect(loadMembers(server(no('refused')))).rejects.toEqual(new ApiFailure('refused'));
  });

  it('treats an answer of the wrong shape as a busy server', async () => {
    await expect(loadMembers(server(yes('nonsense')))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });
});

describe('loadMember', () => {
  it('asks our server for one account by its id', async () => {
    const call = server(yes(row));
    await expect(loadMember(ID, call)).resolves.toMatchObject({ id: ID });
    expect(call).toHaveBeenCalledWith(`/members/${ID}`);
  });

  it('answers null for an id our server does not know', async () => {
    await expect(loadMember(ID, server(no('not-found')))).resolves.toBeNull();
  });

  it('passes on other problems, and a wrong shape as a busy server', async () => {
    await expect(loadMember(ID, server(no('network')))).rejects.toEqual(new ApiFailure('network'));
    await expect(loadMember(ID, server(yes({ id: ID })))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });
});

describe('membersQuery', () => {
  it("labels the saved list with the admin's own account (decision 0067)", () => {
    expect(membersQuery({ role: 'system_admin', userId: 'admin-1' })).toEqual({
      key: ['members', 'admin-1'],
      on: true,
    });
  });

  it('never asks for owners, trainers or anyone signed out', () => {
    expect(membersQuery({ role: 'owner', userId: 'owner-1' }).on).toBe(false);
    expect(membersQuery({ role: 'trainer', userId: 'trainer-1' }).on).toBe(false);
    expect(membersQuery(undefined)).toEqual({ key: ['members', undefined], on: false });
  });
});
