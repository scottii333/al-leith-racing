import { createApiClient } from '@/lib/api/client';
import {
  askAccountAgain,
  askOnce,
  isRulesRefusal,
  RULES_NOT_AGREED_CODE,
  setAccountReader,
} from '@/lib/api/rules-refusal';

const BASE = 'https://api.example.com';
const withPass = () => Promise.resolve('the-pass');
const refusal = { statusCode: 403, error: 'Forbidden', errorCode: RULES_NOT_AGREED_CODE };
const reply = (status: number, body?: string) =>
  jest.fn(() => Promise.resolve(new Response(body, { status })));

describe('isRulesRefusal', () => {
  it('recognises the 403 that carries the rules code', async () => {
    const answer = new Response(JSON.stringify(refusal), { status: 403 });
    await expect(isRulesRefusal(answer)).resolves.toBe(true);
  });

  it.each([
    ['a 403 with no body', 403, undefined],
    ['a 403 that is not JSON', 403, '<html>'],
    ['a 403 with no code', 403, JSON.stringify({ statusCode: 403, error: 'Forbidden' })],
    ['a 403 with another code', 403, JSON.stringify({ errorCode: 'something_else' })],
    ['a 403 whose body is a list', 403, JSON.stringify([RULES_NOT_AGREED_CODE])],
    ['the code on another status', 400, JSON.stringify(refusal)],
  ])('does not take %s for it', async (_, status, body) => {
    await expect(isRulesRefusal(new Response(body, { status }))).resolves.toBe(false);
  });
});

describe('askOnce', () => {
  it('asks once for calls made together, then again for a later call', async () => {
    let finish: () => void = () => undefined;
    const ask = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const once = askOnce(ask);
    const together = Promise.all([once(), once()]);
    await Promise.resolve();
    expect(ask).toHaveBeenCalledTimes(1);
    finish();
    await together;
    const again = once();
    await Promise.resolve();
    finish();
    await again;
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it('never fails, and asks again after a failure', async () => {
    const ask = jest
      .fn<Promise<void>, []>()
      .mockRejectedValueOnce(new Error('no connection'))
      .mockImplementationOnce(() => {
        throw new Error('broken');
      });
    const once = askOnce(ask);
    await expect(once()).resolves.toBeUndefined();
    await expect(once()).resolves.toBeUndefined();
    expect(ask).toHaveBeenCalledTimes(2);
  });
});

describe('the account asked again after a rules refusal', () => {
  it('uses the reader the sign-in code gave, once for calls made together', async () => {
    const read = jest.fn(() => Promise.resolve());
    setAccountReader(read);
    await Promise.all([askAccountAgain(), askAccountAgain()]);
    expect(read).toHaveBeenCalledTimes(1);
    setAccountReader(() => Promise.resolve());
  });
});

describe('createApiClient and the community rules', () => {
  it('asks the account again before it says refused, so the rules show first', async () => {
    const order: string[] = [];
    const onRulesNotAgreed = jest.fn(async () => {
      await Promise.resolve();
      order.push('asked again');
    });
    const call = createApiClient({
      baseUrl: BASE,
      getPass: withPass,
      fetch: reply(403, JSON.stringify(refusal)),
      onRulesNotAgreed,
    });
    const answer = await call('/updates/u1/comments', { post: { body: 'Well run' } });
    order.push('answered');
    expect(answer).toEqual({ ok: false, problem: 'refused' });
    expect(onRulesNotAgreed).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['asked again', 'answered']);
  });

  it.each([
    ['a 403 with no body', 403, undefined],
    ['a 403 that is not JSON', 403, 'Forbidden'],
    ['a 403 with another code', 403, JSON.stringify({ errorCode: 'something_else' })],
    ['the rules code on a 400', 400, JSON.stringify(refusal)],
    ['the rules code on a 500', 500, JSON.stringify(refusal)],
  ])('does not ask again for %s, and says what it said before', async (_, status, body) => {
    const onRulesNotAgreed = jest.fn(() => Promise.resolve());
    const call = createApiClient({
      baseUrl: BASE,
      getPass: withPass,
      fetch: reply(status, body),
      onRulesNotAgreed,
    });
    const expected = status === 403 || status === 400 ? 'refused' : 'unavailable';
    await expect(call('/horses', { post: {} })).resolves.toMatchObject({
      ok: false,
      problem: expected,
    });
    expect(onRulesNotAgreed).not.toHaveBeenCalled();
  });

  it('says refused as before when the build gives nothing to ask with', async () => {
    const call = createApiClient({
      baseUrl: BASE,
      getPass: withPass,
      fetch: reply(403, JSON.stringify(refusal)),
    });
    await expect(call('/horses', { post: {} })).resolves.toEqual({ ok: false, problem: 'refused' });
  });

  it('never asks again because of the answer to asking who this is', async () => {
    const onRulesNotAgreed = jest.fn(() => Promise.resolve());
    const call = createApiClient({
      baseUrl: BASE,
      getPass: withPass,
      fetch: reply(403, JSON.stringify(refusal)),
      onRulesNotAgreed,
    });
    await expect(call('/me')).resolves.toEqual({ ok: false, problem: 'refused' });
    expect(onRulesNotAgreed).not.toHaveBeenCalled();
  });
});
