import type { ContentWrite } from '@/lib/api/admin-content-write';
import { win } from '@/lib/content/test-answer';

import { winOfAnswer, winWrites } from './admin-content-wins-write';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));

const saved: ContentWrite = { ok: true, data: undefined };

function writes() {
  const write = jest.fn((_path: string, _request: object) => Promise.resolve(saved));
  return { write, ...winWrites(write) };
}

describe('winWrites', () => {
  it('adds a win with a POST to the wins address', async () => {
    const { write, create } = writes();
    await create({ raceNameEn: 'Prix' });
    expect(write).toHaveBeenCalledWith('/admin/content/wins', { post: { raceNameEn: 'Prix' } });
  });

  it('saves the whole win again with the version the admin saw', async () => {
    const { write, update } = writes();
    await update('w1', { raceNameEn: 'Prix' }, 4);
    expect(write).toHaveBeenCalledWith('/admin/content/wins/w1', {
      patch: { raceNameEn: 'Prix', expectedVersion: 4 },
    });
  });

  it('hides with DELETE and brings back with a POST to restore', async () => {
    const { write, hide, restore } = writes();
    await hide('w1');
    expect(write).toHaveBeenLastCalledWith('/admin/content/wins/w1', { remove: true });
    await restore('w1');
    expect(write).toHaveBeenLastCalledWith('/admin/content/wins/w1/restore', { post: {} });
  });

  it('encodes the id into the address', async () => {
    const { write, hide } = writes();
    await hide('a/b');
    expect(write).toHaveBeenCalledWith('/admin/content/wins/a%2Fb', { remove: true });
  });
});

describe('winOfAnswer', () => {
  it('reads the saved win out of a good answer', () => {
    const answer = { ok: true as const, data: { ...win, version: 1, hidden: false } };
    expect(winOfAnswer(answer)?.id).toBe(win.id);
  });

  it('gives nothing for a refusal or an answer that is not a win', () => {
    expect(winOfAnswer({ ok: false, problem: 'refused' })).toBeUndefined();
    expect(winOfAnswer({ ok: true, data: { id: 'x' } })).toBeUndefined();
  });
});
