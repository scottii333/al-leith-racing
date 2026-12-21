import {
  contentProblemFor,
  listsAfterContentWrite,
  writeContent,
} from '@/lib/api/admin-content-write';
import type { ApiAnswer, ApiRequest } from '@/lib/api/client';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));

type Refused = Extract<ApiAnswer, { ok: false }>;

const serverSays = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

describe('contentProblemFor', () => {
  it('reads version_conflict as "someone changed this"', () => {
    expect(contentProblemFor({ ok: false, problem: 'conflict', code: 'version_conflict' })).toBe(
      'conflict',
    );
  });

  it.each([
    'name_taken',
    'win_exists',
    'horse_in_use',
    'horse_hidden',
    'order_mismatch',
    'alt_required',
    'limit_reached',
    'reference_not_found',
    'translation_not_configured',
    'translation_failed',
  ])('keeps the rule %s as its own reason', (code) => {
    expect(contentProblemFor({ ok: false, problem: 'conflict', code })).toBe(code);
  });

  it('turns a code we do not know, or none, into the usual save problems', () => {
    expect(contentProblemFor({ ok: false, problem: 'conflict', code: 'brand_new_rule' })).toBe(
      'refused',
    );
    expect(contentProblemFor({ ok: false, problem: 'conflict' })).toBe('refused');
    expect(contentProblemFor({ ok: false, problem: 'refused' })).toBe('refused');
    expect(contentProblemFor({ ok: false, problem: 'network' })).toBe('network');
    expect(contentProblemFor({ ok: false, problem: 'no-pass' })).toBe('network');
    expect(contentProblemFor({ ok: false, problem: 'unavailable' })).toBe('unavailable');
    expect(contentProblemFor({ ok: false, problem: 'signed-out' })).toBe('signed-out');
  });

  it('says not-found for an item that is gone', () => {
    expect(contentProblemFor({ ok: false, problem: 'not-found' })).toBe('not-found');
  });
});

describe('writeContent', () => {
  it('sends the request as given and returns the saved answer', async () => {
    const call = serverSays({ ok: true, data: { id: 'x', version: 4 } });
    await expect(
      writeContent('/admin/content/horses/x', { patch: { name: 'Vercors' } }, call),
    ).resolves.toEqual({ ok: true, data: { id: 'x', version: 4 } });
    expect(call).toHaveBeenCalledWith('/admin/content/horses/x', { patch: { name: 'Vercors' } });
  });

  it('gives the reason when the server refuses', async () => {
    const refused: Refused = { ok: false, problem: 'conflict', code: 'name_taken' };
    await expect(
      writeContent('/admin/content/horses', { post: {} }, serverSays(refused)),
    ).resolves.toEqual({
      ok: false,
      problem: 'name_taken',
    });
  });
});

describe('listsAfterContentWrite', () => {
  it('asks the admin lists and the public content again after any outcome but a sign-out', () => {
    const both = [['admin-content'], ['content']];
    expect(listsAfterContentWrite({ ok: true, data: null })).toEqual(both);
    expect(listsAfterContentWrite({ ok: false, problem: 'network' })).toEqual(both);
    expect(listsAfterContentWrite({ ok: false, problem: 'conflict' })).toEqual(both);
    expect(listsAfterContentWrite({ ok: false, problem: 'signed-out' })).toEqual([]);
  });
});
