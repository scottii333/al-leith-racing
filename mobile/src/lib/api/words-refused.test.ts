import { createApiClient } from '@/lib/api/client';
import { editComment, sendComment } from '@/lib/api/comments';
import { editHorse } from '@/lib/api/edit-horse';
import { saveUpdateEdit } from '@/lib/api/edit-update';
import { addWin, editWin } from '@/lib/api/horse-win-save';
import { addHorse } from '@/lib/api/horses';
import { createUpdate } from '@/lib/api/post-update';
import { addRace, editRace } from '@/lib/api/trainer-races';

const ID = '11111111-1111-4111-8111-111111111111';

// The whole answer of our server (backend/src/common/words-allowed.ts), read by the real client.
const refusal = {
  statusCode: 400,
  error: 'Bad Request',
  message: 'Some words are not allowed. Change them and try again.',
  errorCode: 'words_not_allowed',
  fields: ['description'],
};
const call = createApiClient({
  baseUrl: 'https://api.example.com',
  getPass: () => Promise.resolve('the-pass'),
  fetch: () => Promise.resolve(new Response(JSON.stringify(refusal), { status: 400 })),
});

const race = { horseId: ID, raceName: 'x', racecourse: 'x', raceDate: '2027-01-01' };
const win = { raceName: 'x', racecourse: 'x', country: 'AE', raceDate: '2026-01-01' } as const;
const edit = { horseId: null, feeling: null, description: 'x', media: [] };

describe('a rude word refused by our server', () => {
  it.each([
    ['a comment', () => sendComment(ID, 'x', call)],
    ['a reply', () => sendComment(ID, 'x', call, { parentId: ID })],
    ['a changed comment', () => editComment(ID, ID, 'x', call)],
    ['a new update', () => createUpdate({ media: [], description: 'x' }, call)],
    ['an edited update', () => saveUpdateEdit(ID, edit, call)],
    ['a new horse', () => addHorse({ name: 'x' }, call)],
    ['an edited horse', async () => (await editHorse(ID, { name: 'x' }, call)).result],
    ['a new race', () => addRace(race, call)],
    ['an edited race', () => editRace(ID, race, call)],
    ['a new win', () => addWin(ID, win, call)],
    ['an edited win', () => editWin(ID, win, call)],
  ])('is told apart from any other refusal for %s', async (_what, send) => {
    await expect(send()).resolves.toBe('words');
  });
});
