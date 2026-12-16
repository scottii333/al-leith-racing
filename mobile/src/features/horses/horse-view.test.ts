import type { ServerHorse } from '@/lib/api/horses';
import type { StableHorse } from '@/lib/data/stable-horses';

import { horsePageChoice, horseView } from './horse-view';

const star: ServerHorse = { id: '1', key: 'sample-star', name: 'Sample Star', trainers: [] };
const own = [star];
const calm = { slow: false, failed: false };

describe('horseView', () => {
  it("opens one of the trainer's own horses", () => {
    expect(horseView({ horses: own, key: 'sample-star', ...calm })).toEqual({
      show: 'page',
      horse: star,
    });
  });

  it.each([
    ["another trainer's horse", 'miss-yechance'],
    ['a made-up key', '../settings'],
    ['no key', undefined],
  ])('says not found for %s', (_, key) => {
    expect(horseView({ horses: own, key, ...calm })).toEqual({ show: 'not-found' });
  });

  it('shows nothing, then the shimmer, while the horses load', () => {
    expect(horseView({ horses: undefined, key: 'sample-star', ...calm }).show).toBe('quiet');
    const slow = { slow: true, failed: false };
    expect(horseView({ horses: undefined, key: 'sample-star', ...slow }).show).toBe('shimmer');
  });

  it('keeps the shimmer for its minimum time, even once the horses are in', () => {
    expect(horseView({ horses: own, key: 'sample-star', slow: true, failed: false }).show).toBe(
      'shimmer',
    );
  });

  it('says the horses could not load, never "not found", when nothing loaded', () => {
    expect(
      horseView({ horses: undefined, key: 'sample-star', slow: false, failed: true }).show,
    ).toBe('problem');
  });

  it('opens the horse from a saved copy when a refresh failed', () => {
    expect(horseView({ horses: own, key: 'sample-star', slow: false, failed: true }).show).toBe(
      'page',
    );
  });
});

describe('horsePageChoice', () => {
  const listed: StableHorse = {
    key: 'vercors',
    name: 'Vercors',
    trainers: [],
    details: {},
    wins: [],
  };
  const sameKey: StableHorse = { ...listed, key: 'sample-star', name: 'Listed Star' };

  it("shows our server's horse, even when a listed horse has the same key", () => {
    const view = horseView({ horses: own, key: 'sample-star', ...calm });
    expect(horsePageChoice(view, star, sameKey)).toEqual({ show: 'horse', horse: star });
  });

  it('shows a listed horse once our server does not know the key, or could not answer', () => {
    const unknown = horseView({ horses: own, key: 'vercors', ...calm });
    expect(horsePageChoice(unknown, undefined, listed)).toEqual({ show: 'horse', horse: listed });
    const down = horseView({ horses: undefined, key: 'vercors', slow: false, failed: true });
    expect(horsePageChoice(down, undefined, listed)).toEqual({ show: 'horse', horse: listed });
  });

  it('never shows a listed horse while our server is still answering', () => {
    const quiet = horseView({ horses: undefined, key: 'vercors', ...calm });
    expect(horsePageChoice(quiet, undefined, listed).show).toBe('quiet');
    const slow = horseView({ horses: undefined, key: 'vercors', slow: true, failed: false });
    expect(horsePageChoice(slow, undefined, listed).show).toBe('shimmer');
  });

  it('says not found, or the problem, when no listed horse is passed (a trainer, rule R3)', () => {
    const unknown = horseView({ horses: own, key: 'vercors', ...calm });
    expect(horsePageChoice(unknown, undefined, undefined)).toEqual({ show: 'not-found' });
    const down = horseView({ horses: undefined, key: 'vercors', slow: false, failed: true });
    expect(horsePageChoice(down, undefined, undefined).show).toBe('problem');
  });
});
