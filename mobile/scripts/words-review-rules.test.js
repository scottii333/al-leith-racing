const {
  buildReport,
  buildRequest,
  isRetryable,
  localChecks,
  pairsOf,
  reviewBatch,
  summarize,
  toBatches,
} = require('./words-review-rules');

const answer = (results) => ({
  output: [
    { type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ results }) }] },
  ],
});
const reply = (status, body) => ({ ok: status === 200, status, json: async () => body });
const noWait = async () => undefined;

describe('toBatches', () => {
  it('cuts a list into parts of at most the size', () => {
    expect(toBatches([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(toBatches([], 2)).toEqual([]);
  });
});

describe('localChecks', () => {
  const problems = (en, ar) => localChecks(en, ar).map((p) => `${p.key}: ${p.problem}`);

  it('passes matching files', () => {
    expect(problems({ a: { b: 'Hi {name}' } }, { a: { b: 'مرحبا {name}' } })).toEqual([]);
  });

  it('finds missing keys on either side', () => {
    expect(problems({ a: 'x' }, { b: 'ب' })).toEqual([
      'a: missing in ar.json',
      'b: missing in en.json',
    ]);
  });

  it('finds different placeholders', () => {
    expect(problems({ a: '{count} horses' }, { a: '{n} خيول' })[0]).toContain(
      'placeholders differ',
    );
  });

  it('lets an Arabic plural form drop the count but not add a new one', () => {
    const en = { horses: { other: '{count} horses' } };
    expect(problems(en, { horses: { other: '{count} خيل', two: 'حصانان' } })).toEqual([]);
    expect(problems(en, { horses: { other: '{count} خيل', few: '{x} خيول' } })[0]).toContain(
      'placeholders differ',
    );
  });

  it('flags Arabic text without Arabic letters unless it is a name or a placeholder', () => {
    expect(problems({ a: 'Save' }, { a: 'Save' })).toEqual([
      'a: Arabic text has no Arabic letters',
    ]);
    expect(problems({ a: 'Al Leith Racing' }, { a: 'Al Leith Racing' })).toEqual([]);
    expect(problems({ a: '{count}' }, { a: '{count}' })).toEqual([]);
  });
});

describe('buildRequest', () => {
  it('sends the words as data with no storage and structured output', () => {
    const request = buildRequest([{ key: 'a', en: 'x', ar: 'س' }], 'some-model');
    expect(request).toMatchObject({
      model: 'some-model',
      store: false,
      reasoning: { effort: 'low' },
    });
    expect(request.text.format).toMatchObject({ type: 'json_schema', strict: true });
    expect(JSON.parse(request.input).items).toHaveLength(1);
  });
});

describe('reviewBatch', () => {
  const batch = [
    { key: 'a', en: 'x', ar: 'س' },
    { key: 'b', en: 'y', ar: 'ص' },
  ];
  const options = (fetchFn) => ({ apiKey: 'test-key', model: 'm', fetchFn, wait: noWait });

  it('returns a verdict per key and marks a missing answer as wrong', async () => {
    const fetchFn = jest.fn(async () =>
      reply(200, answer([{ key: 'a', verdict: 'ok', reason: '', suggestion: '' }])),
    );
    const results = await reviewBatch(batch, options(fetchFn));
    expect(results.map((r) => [r.key, r.verdict])).toEqual([
      ['a', 'ok'],
      ['b', 'wrong'],
    ]);
    expect(fetchFn.mock.calls[0][1].headers.authorization).toBe('Bearer test-key');
  });

  it('waits and tries again after a rate limit', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValueOnce(reply(429, { error: { code: 'rate_limit_exceeded' } }))
      .mockResolvedValueOnce(reply(200, answer([])));
    await reviewBatch(batch, options(fetchFn));
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('never retries a billing or sign-in error and keeps the key out of the message', async () => {
    const fetchFn = jest.fn(async () => reply(429, { error: { code: 'insufficient_quota' } }));
    const failure = reviewBatch(batch, options(fetchFn));
    await expect(failure).rejects.toThrow('insufficient_quota');
    await expect(failure).rejects.not.toThrow('test-key');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(isRetryable(401, 'invalid_api_key')).toBe(false);
  });

  it('gives up after the retry limit', async () => {
    const fetchFn = jest.fn(async () => reply(429, { error: { code: 'slow_down' } }));
    await expect(reviewBatch(batch, options(fetchFn))).rejects.toThrow('429');
    expect(fetchFn).toHaveBeenCalledTimes(6);
  });
});

describe('buildReport', () => {
  const pairs = pairsOf({ a: 'Save', b: 'Back | home' }, { a: 'حفظ', b: 'رجوع' });
  const results = [
    { key: 'a', verdict: 'ok', reason: '', suggestion: '' },
    { key: 'b', verdict: 'suggest', reason: 'Wording', suggestion: 'عودة' },
  ];

  it('lists only the words that are not ok, with the bar escaped', () => {
    const report = buildReport({
      pairs,
      results,
      localProblems: [{ key: 'c', problem: 'missing in ar.json' }],
      model: 'm',
    });
    expect(report).toContain('| b | Back \\| home | رجوع | suggest | Wording | عودة |');
    expect(report).not.toContain('| a |');
    expect(report).toContain('`c`: missing in ar.json');
  });

  it('counts the verdicts', () => {
    expect(summarize(results, [])).toEqual({ ok: 1, suggest: 1, wrong: 0, local: 0 });
  });
});
