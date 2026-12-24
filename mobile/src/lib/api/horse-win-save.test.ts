import type { ApiAnswer } from '@/lib/api/client';
import { addWin, editWin, refreshesRecord, removeWin } from '@/lib/api/horse-win-save';
import type { CheckedWin } from '@/lib/data/horse-win-input';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const HORSE = '01900000-0000-7000-8000-0000000000d1';
const WIN = '01900000-0000-7000-8000-0000000000c1';
const win: CheckedWin = {
  raceName: 'Test race',
  racecourse: 'Meydan',
  country: 'AE',
  raceDate: '2026-12-18',
};
const answering = (answer: ApiAnswer) => jest.fn(() => Promise.resolve(answer));
const saved = { ok: true, data: {} } as const;

describe('addWin', () => {
  it('posts the whole win to the horse', async () => {
    const call = answering(saved);
    await expect(addWin(HORSE, win, call)).resolves.toBe('saved');
    expect(call).toHaveBeenCalledWith(`/horses/${HORSE}/wins`, { post: win });
  });

  it('never sends an id our server would refuse', async () => {
    const call = answering(saved);
    await expect(addWin('../horses', win, call)).resolves.toBe('not-found');
    expect(call).not.toHaveBeenCalled();
  });

  it.each([
    ['conflict', 'duplicate'],
    ['not-found', 'not-found'],
    ['signed-out', 'signed-out'],
    ['refused', 'refused'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
  ] as const)('explains a %s answer as %s', async (problem, result) => {
    await expect(addWin(HORSE, win, answering({ ok: false, problem }))).resolves.toBe(result);
  });
});

describe('editWin', () => {
  it('patches the whole win, so a box left out is cleared', async () => {
    const call = answering(saved);
    await expect(editWin(WIN, win, call)).resolves.toBe('saved');
    expect(call).toHaveBeenCalledWith(`/horse-wins/${WIN}`, { patch: win });
  });

  it('says duplicate for a 409 and never sends a bad id', async () => {
    await expect(editWin(WIN, win, answering({ ok: false, problem: 'conflict' }))).resolves.toBe(
      'duplicate',
    );
    const call = answering(saved);
    await expect(editWin('x', win, call)).resolves.toBe('not-found');
    expect(call).not.toHaveBeenCalled();
  });
});

describe('removeWin', () => {
  it('asks our server to remove that win', async () => {
    const call = answering({ ok: true, data: null });
    await expect(removeWin(WIN, call)).resolves.toBe('removed');
    expect(call).toHaveBeenCalledWith(`/horse-wins/${WIN}`, { remove: true });
  });

  it('takes a win that is already gone as removed', async () => {
    await expect(removeWin(WIN, answering({ ok: false, problem: 'not-found' }))).resolves.toBe(
      'removed',
    );
  });

  it.each([
    ['refused', 'refused'],
    ['network', 'network'],
    ['unavailable', 'unavailable'],
    ['signed-out', 'signed-out'],
  ] as const)('explains a %s answer as %s', async (problem, result) => {
    await expect(removeWin(WIN, answering({ ok: false, problem }))).resolves.toBe(result);
  });
});

describe('refreshesRecord', () => {
  it('asks the Record again unless nothing could have changed', () => {
    ['saved', 'duplicate', 'not-found', 'removed', 'network', 'unavailable'].forEach((result) => {
      expect(refreshesRecord(result as never)).toBe(true);
    });
    expect(refreshesRecord('refused')).toBe(false);
    expect(refreshesRecord('words')).toBe(false);
    expect(refreshesRecord('signed-out')).toBe(false);
  });
});
