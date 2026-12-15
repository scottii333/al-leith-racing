import type { ServerHorse } from '@/lib/api/horses';

import { ownHorseView } from './own-horse';

const star: ServerHorse = { id: '1', key: 'sample-star', name: 'Sample Star', trainers: [] };
const own = [star];
const calm = { slow: false, failed: false };

describe('ownHorseView', () => {
  it("opens one of the trainer's own horses", () => {
    expect(ownHorseView({ horses: own, key: 'sample-star', ...calm })).toEqual({
      show: 'page',
      horse: star,
    });
  });

  it.each([
    ["another trainer's horse", 'miss-yechance'],
    ['a made-up key', '../settings'],
    ['no key', undefined],
  ])('says not found for %s', (_, key) => {
    expect(ownHorseView({ horses: own, key, ...calm })).toEqual({ show: 'not-found' });
  });

  it('shows nothing, then the shimmer, while the horses load', () => {
    expect(ownHorseView({ horses: undefined, key: 'sample-star', ...calm }).show).toBe('quiet');
    const slow = { slow: true, failed: false };
    expect(ownHorseView({ horses: undefined, key: 'sample-star', ...slow }).show).toBe('shimmer');
  });

  it('keeps the shimmer for its minimum time, even once the horses are in', () => {
    expect(ownHorseView({ horses: own, key: 'sample-star', slow: true, failed: false }).show).toBe(
      'shimmer',
    );
  });

  it('says the horses could not load, never "not found", when nothing loaded', () => {
    expect(
      ownHorseView({ horses: undefined, key: 'sample-star', slow: false, failed: true }).show,
    ).toBe('problem');
  });

  it('opens the horse from a saved copy when a refresh failed', () => {
    expect(ownHorseView({ horses: own, key: 'sample-star', slow: false, failed: true }).show).toBe(
      'page',
    );
  });
});
