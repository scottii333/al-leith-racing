import { MutationObserver, QueryClient } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import {
  likeEverywhere,
  likeInSaved,
  likeMutation,
  likeUpdate,
  unlikeUpdate,
  withLike,
} from '@/lib/api/likes';
import { callApi } from '@/lib/api/our-api';
import type { ServerUpdate } from '@/lib/api/updates';
import { getToast, hideToast } from '@/lib/toast';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ID = '01900000-0000-7000-8000-0000000000a1';
const OTHER = '01900000-0000-7000-8000-0000000000a2';
const update = (id: string, likeCount = 1, likedByMe = false): ServerUpdate => ({
  id,
  createdAt: '2026-12-16T09:30:00.000Z',
  trainer: { id: '01900000-0000-7000-8000-00000000000c', name: 'Karl Burke' },
  horse: 'Miss Yechance',
  likeCount,
  commentCount: 0,
  likedByMe,
  videos: [],
});

// Kept until the test ends, so no clean-up timer is left running after it.
const newClient = () =>
  new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });

const answer = (result: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(result));

describe('likeUpdate and unlikeUpdate', () => {
  it('sets the like with PUT and takes it away with DELETE, on the update’s own address', async () => {
    const call = answer({ ok: true, data: null });
    await likeUpdate(ID, call);
    expect(call).toHaveBeenLastCalledWith(`/updates/${ID}/like`, { put: true });
    await unlikeUpdate(ID, call);
    expect(call).toHaveBeenLastCalledWith(`/updates/${ID}/like`, { remove: true });
  });

  it('never sends an id our server would refuse', async () => {
    const call = answer({ ok: true, data: null });
    for (const id of ['', 'u-1', '../members', `${ID}/../x`]) {
      await expect(likeUpdate(id, call)).rejects.toEqual(new ApiFailure('not-found'));
    }
    expect(call).not.toHaveBeenCalled();
  });

  it('passes on why our server gave nothing back', async () => {
    const call = answer({ ok: false, problem: 'not-found' });
    await expect(likeUpdate(ID, call)).rejects.toMatchObject({ problem: 'not-found' });
    await expect(unlikeUpdate(ID, answer({ ok: false, problem: 'network' }))).rejects.toMatchObject(
      { problem: 'network' },
    );
  });
});

describe('withLike', () => {
  it('counts a like once and takes it away once (R6)', () => {
    const liked = withLike(update(ID, 2), true);
    expect(liked).toMatchObject({ likeCount: 3, likedByMe: true });
    expect(withLike(liked, true)).toBe(liked);
    expect(withLike(liked, false)).toMatchObject({ likeCount: 2, likedByMe: false });
  });

  it('never counts below none', () => {
    expect(withLike(update(ID, 0, true), false).likeCount).toBe(0);
  });
});

describe('likeInSaved', () => {
  it('changes only that update, in a list or on its own', () => {
    const list = [update(ID), update(OTHER)];
    const changed = likeInSaved(list, { id: ID, liked: true });
    expect(Array.isArray(changed) && changed.map((one) => one.likedByMe)).toEqual([true, false]);
    expect(likeInSaved(update(ID), { id: ID, liked: true })).toMatchObject({ likeCount: 2 });
    expect(likeInSaved(update(OTHER), { id: ID, liked: true })).toMatchObject({ likeCount: 1 });
  });

  it('leaves "not found" and nothing saved as they are', () => {
    expect(likeInSaved(null, { id: ID, liked: true })).toBeNull();
    expect(likeInSaved(undefined, { id: ID, liked: true })).toBeUndefined();
  });
});

describe('likeEverywhere', () => {
  it("sets the like on every saved copy of this person's, and never on another person's", () => {
    const client = newClient();
    client.setQueryData(['updates', 'me'], [update(ID)]);
    client.setQueryData(['updates', 'me', 'one', ID], update(ID));
    client.setQueryData(['updates', 'me', 'trainer', 'karl'], [update(ID)]);
    client.setQueryData(['updates', 'someone'], [update(ID)]);
    likeEverywhere(client, ['updates', 'me'], { id: ID, liked: true });
    expect(client.getQueryData(['updates', 'me'])).toEqual([update(ID, 2, true)]);
    expect(client.getQueryData(['updates', 'me', 'one', ID])).toEqual(update(ID, 2, true));
    expect(client.getQueryData(['updates', 'me', 'trainer', 'karl'])).toEqual([
      update(ID, 2, true),
    ]);
    expect(client.getQueryData(['updates', 'someone'])).toEqual([update(ID)]);
  });
});

describe('likeMutation', () => {
  const send = jest.mocked(callApi);
  const tap = (client: QueryClient, liked: boolean) =>
    new MutationObserver(client, likeMutation(client, ['updates', 'me'], 'Like not saved.'))
      .mutate({ id: ID, liked })
      .catch(() => undefined);

  beforeEach(() => send.mockReset());
  afterEach(hideToast);

  it('shows the like before our server answers, keeps it on a yes, then asks again', async () => {
    const client = newClient();
    client.setQueryData(['updates', 'me'], [update(ID)]);
    let yes = () => {};
    send.mockReturnValue(new Promise((resolve) => (yes = () => resolve({ ok: true, data: null }))));
    const refresh = jest.spyOn(client, 'invalidateQueries');
    const done = tap(client, true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(client.getQueryData(['updates', 'me'])).toEqual([update(ID, 2, true)]);
    expect(refresh).not.toHaveBeenCalled();
    yes();
    await done;
    expect(client.getQueryData(['updates', 'me'])).toEqual([update(ID, 2, true)]);
    expect(refresh).toHaveBeenCalledWith({ queryKey: ['updates', 'me'] });
    expect(getToast()).toBeUndefined();
  });

  it('puts the like back and says so when our server refuses or cannot be reached', async () => {
    for (const problem of ['refused', 'network'] as const) {
      const client = newClient();
      client.setQueryData(['updates', 'me'], [update(ID, 3, true)]);
      send.mockResolvedValue({ ok: false, problem });
      await tap(client, false);
      expect(client.getQueryData(['updates', 'me'])).toEqual([update(ID, 3, true)]);
      expect(getToast()?.text).toBe('Like not saved.');
    }
  });
});
