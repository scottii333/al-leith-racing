import { MEMORY_LIMIT, readMemory, readMessage } from './game-messages';

describe('readMessage', () => {
  it('reads what the game says', () => {
    expect(readMessage('{"type":"ready"}')).toEqual({ type: 'ready' });
    expect(readMessage('{"type":"close"}')).toEqual({ type: 'close' });
    expect(readMessage('{"type":"save","saved":{"best":61.2}}')).toEqual({
      type: 'save',
      saved: { best: 61.2 },
    });
  });

  it('leaves alone anything it does not know', () => {
    for (const data of ['', 'close', 'null', '[]', '{"type":"open"}', '{"type":"save"}']) {
      expect(readMessage(data)).toBeUndefined();
    }
    expect(readMessage('{"type":"save","saved":[1]}')).toBeUndefined();
  });
});

describe('readMemory', () => {
  it('gives back what was saved', () => {
    expect(readMemory('{"best":61.2,"races":3}')).toEqual({ best: 61.2, races: 3 });
  });

  it('starts fresh when the saved text is missing, damaged or too long', () => {
    for (const text of [null, undefined, '', '{"best":', '[1]', '7', 'null']) {
      expect(readMemory(text)).toEqual({});
    }
    expect(readMemory(`{"a":"${'x'.repeat(MEMORY_LIMIT)}"}`)).toEqual({});
  });
});
