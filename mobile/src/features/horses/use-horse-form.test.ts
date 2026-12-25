import type { ApiAnswer } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { getToast, hideToast } from '@/lib/toast';

import { drawHook } from './draw-hook';
import { startOfHorse } from './horse-editing';
import { useHorseForm } from './use-horse-form';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/upload-file', () => ({ sizeOfFile: () => 1000, uploadFile: jest.fn() }));

const mockCall = jest.mocked(callApi);
const lost: ApiAnswer = { ok: false, problem: 'network' };
const answer = (slug: string): ApiAnswer => ({
  ok: true,
  data: { id: 'h1', slug, name: 'New Star', trainers: [] },
});
const horse = {
  id: 'h1',
  key: 'sample-star',
  name: 'Sample Star',
  trainers: [],
  details: {},
  wins: [],
};

/** Edit horse, opened on Sample Star, with the name already changed to New Star. */
async function renaming(existing: () => { id: string; name: string }[]) {
  const onSaved = jest.fn();
  const onDone = jest.fn();
  const editing = { id: 'h1', start: startOfHorse(horse), hasWins: false, onSaved };
  const form = await drawHook(() => useHorseForm(existing(), onDone, editing));
  await form.run(({ set }) => set('name', 'New Star'));
  return { form, onSaved, onDone };
}

beforeEach(() => mockCall.mockReset());
afterEach(() => hideToast());

describe('Save in Edit horse', () => {
  const stable = () => [{ id: 'h1', name: 'Sample Star' }];

  it.each([
    ["a member's horse", 'new-star'],
    ["a review account's horse", 'new-star-r1'],
  ])('hands on the link our server made for %s, never the name', async (_whose, slug) => {
    mockCall.mockResolvedValue(answer(slug));
    const { form, onSaved, onDone } = await renaming(stable);
    await form.run(({ save }) => save());
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls).toEqual([[slug]]);
    await form.close();
  });

  it('says the photo did not arrive after the name was saved, and still moves to the new link', async () => {
    mockCall.mockResolvedValueOnce(answer('new-star')).mockResolvedValue(lost);
    const { form, onSaved } = await renaming(stable);
    const photo = { uri: 'file:///star.jpg', width: 1, height: 1, mimeType: 'image/jpeg' };
    await form.run(({ setPhoto }) => setPhoto({ kind: 'set', photo }));
    await form.run(({ save }) => save());
    expect(getToast()?.text).toBe('Saved, but the photo did not arrive.');
    expect(onSaved.mock.calls).toEqual([['new-star']]);
    await form.close();
  });

  it('can be tapped again when the answer was lost, though the list already has the new name', async () => {
    let existing = stable();
    mockCall.mockResolvedValueOnce(lost).mockResolvedValue(answer('new-star'));
    const { form, onSaved } = await renaming(() => existing);
    await form.run(({ save }) => save());
    expect(form.now().saveProblem).toBe('network');
    expect(onSaved).not.toHaveBeenCalled();
    existing = [{ id: 'h1', name: 'New Star' }];
    await form.again();
    await form.run(({ save }) => save());
    expect(form.now().problems).toEqual([]);
    expect(onSaved.mock.calls).toEqual([['new-star']]);
    await form.close();
  });
});
