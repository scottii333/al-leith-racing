import { CONTENT_REFUSALS, contentProblemFor } from '@/lib/api/admin-content-write';
import { type ApiAnswer, type ApiRequest, createApiClient } from '@/lib/api/client';
import { saveProblemFor } from '@/lib/api/save-problem';
import { deleteAnswerFor } from '@/lib/auth/delete-account';

import file from '../../../../../backend/samples/refusals.json';

import { sampleBook } from './sample-book';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/content/use-content', () => ({ CONTENT_KEY: ['content'] }));
jest.mock('react-native-get-random-values', () => ({}));
jest.mock('expo-secure-store', () => ({}));

type Asked = { request: { method: string; path: string; body?: object } };
const samples: Record<string, Asked> = file;
const { ask, unread } = sampleBook(file);

const requestOf = ({ method, body }: Asked['request']): ApiRequest => {
  if (method === 'DELETE') return { remove: true };
  if (method === 'PATCH') return { patch: body };
  return method === 'PUT' ? { put: body } : { post: body };
};

/** The refusal with this code as the app's client hands it on, and whether it asked for the rules again. */
async function refusalOf(code: string) {
  const onRulesNotAgreed = jest.fn(() => Promise.resolve());
  const { request } = samples[code]!;
  const answer = await ask(code, ({ fetch }) =>
    createApiClient({
      baseUrl: 'https://api.test',
      getPass: () => Promise.resolve('the-pass'),
      fetch,
      onRulesNotAgreed,
    })(request.path, requestOf(request)),
  );
  return { answer: answer as Extract<ApiAnswer, { ok: false }>, onRulesNotAgreed };
}

describe('the refusals the app looks for by code', () => {
  it.each(CONTENT_REFUSALS)('knows %s from our server', async (code) => {
    expect(contentProblemFor((await refusalOf(code)).answer)).toBe(code);
  });

  it('knows a change someone else made first', async () => {
    expect(contentProblemFor((await refusalOf('version_conflict')).answer)).toBe('conflict');
  });

  it('knows the only system admin left', async () => {
    expect(deleteAnswerFor((await refusalOf('last_system_admin')).answer)).toBe('last-admin');
  });

  it('asks for the community rules again', async () => {
    const { onRulesNotAgreed } = await refusalOf('community_rules_not_agreed');
    expect(onRulesNotAgreed).toHaveBeenCalledTimes(1);
  });

  it('hears that some words are not allowed', async () => {
    expect(saveProblemFor((await refusalOf('words_not_allowed')).answer)).toBe('words');
  });

  it('hears that the files of today are used up', async () => {
    expect(saveProblemFor((await refusalOf('daily_upload_limit')).answer)).toBe('daily-files');
  });

  it('gets the code when a trainer added the most horses or races of a day', async () => {
    const { answer } = await refusalOf('daily_add_limit');
    expect(answer).toMatchObject({ problem: 'unavailable', code: 'daily_add_limit' });
  });
});

it('reads every sample', () => expect(unread()).toEqual([]));
