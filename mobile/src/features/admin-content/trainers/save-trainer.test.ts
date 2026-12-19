import type { ContentTrainer } from '@/lib/api/admin-content-trainers';
import type { ContentWrite } from '@/lib/api/admin-content-write';

import { saveTrainer } from './save-trainer';
import { BLANK_FORM, formOf } from './trainer-form';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));

const ID = '0193a1f2-6c1e-7a3b-8d11-2f6b7c9e0a41';
const wire = (version: number, horseIds: string[] = []) => ({
  id: ID,
  fullName: 'Karl Burke',
  fullNameAr: 'كارل بيرك',
  country: 'uk',
  horseIds,
  hidden: false,
  version,
});
const BASE: ContentTrainer = { ...wire(3), country: 'uk' } as ContentTrainer;
const yes = (data: unknown): Promise<ContentWrite> => Promise.resolve({ ok: true, data });
const no = (problem: 'conflict' | 'refused'): Promise<ContentWrite> =>
  Promise.resolve({ ok: false, problem });

function writes() {
  return {
    create: jest.fn(() => yes(wire(1))),
    edit: jest.fn(() => yes(wire(4))),
    setHorses: jest.fn(() => yes(wire(5, ['h1']))),
  };
}

describe('saveTrainer', () => {
  it('edits with the version it holds, then sets the horses with the new version', async () => {
    const parts = writes();
    const seen: number[] = [];
    const form = { ...formOf(BASE), fullName: 'Karl J Burke', horseIds: ['h1'] };
    const result = await saveTrainer(parts, form, BASE, (trainer) => seen.push(trainer.version));
    expect(result.ok).toBe(true);
    expect(parts.edit).toHaveBeenCalledWith(
      ID,
      expect.objectContaining({ fullName: 'Karl J Burke' }),
      3,
    );
    expect(parts.setHorses).toHaveBeenCalledWith(ID, ['h1'], 4);
    expect(seen).toEqual([4, 5]);
  });

  it('sends only the horses when only they changed, and only the boxes when only they changed', async () => {
    const onlyHorses = writes();
    await saveTrainer(onlyHorses, { ...formOf(BASE), horseIds: ['h1'] }, BASE, () => undefined);
    expect(onlyHorses.edit).not.toHaveBeenCalled();
    expect(onlyHorses.setHorses).toHaveBeenCalledWith(ID, ['h1'], 3);

    const onlyBoxes = writes();
    await saveTrainer(onlyBoxes, { ...formOf(BASE), knownFor: 'Spareo' }, BASE, () => undefined);
    expect(onlyBoxes.setHorses).not.toHaveBeenCalled();
  });

  it('makes a new trainer, then gives it its horses with the first version', async () => {
    const parts = writes();
    const form = {
      ...BLANK_FORM,
      fullName: 'Karl Burke',
      fullNameAr: 'كارل بيرك',
      country: 'uk' as const,
      horseIds: ['h1'],
    };
    await saveTrainer(parts, form, undefined, () => undefined);
    expect(parts.create).toHaveBeenCalledTimes(1);
    expect(parts.setHorses).toHaveBeenCalledWith(ID, ['h1'], 1);
  });

  it('stops at a refusal of the boxes and sends nothing else', async () => {
    const parts = writes();
    parts.edit.mockReturnValue(no('conflict'));
    const onSaved = jest.fn();
    const form = { ...formOf(BASE), knownFor: 'Spareo', horseIds: ['h1'] };
    await expect(saveTrainer(parts, form, BASE, onSaved)).resolves.toEqual({
      ok: false,
      problem: 'conflict',
    });
    expect(parts.setHorses).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('keeps what was saved when the horses are refused', async () => {
    const parts = writes();
    parts.setHorses.mockReturnValue(no('refused'));
    const onSaved = jest.fn();
    const form = { ...formOf(BASE), knownFor: 'Spareo', horseIds: ['h1'] };
    const result = await saveTrainer(parts, form, BASE, onSaved);
    expect(result).toEqual({ ok: false, problem: 'refused' });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it('says unavailable when our server answers a save with something that is not a trainer', async () => {
    const parts = writes();
    parts.edit.mockReturnValue(yes('nope'));
    const form = { ...formOf(BASE), knownFor: 'Spareo' };
    await expect(saveTrainer(parts, form, BASE, () => undefined)).resolves.toEqual({
      ok: false,
      problem: 'unavailable',
    });
  });
});
