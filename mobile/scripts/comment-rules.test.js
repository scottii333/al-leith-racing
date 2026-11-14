const { countSentences, findComments, longComments } = require('./comment-rules');

describe('countSentences', () => {
  it('counts plain sentences, with or without a final full stop', () => {
    expect(countSentences('One. Two! Three?')).toBe(3);
    expect(countSentences('Just one line without a stop')).toBe(1);
    expect(countSentences('')).toBe(0);
  });

  it('ignores dots that do not end a sentence', () => {
    expect(countSentences('See docs/navigation.md and src/lib/x.ts for the 1.5 version.')).toBe(1);
    expect(countSentences('Short words, e.g. this, i.e. that, etc. are fine.')).toBe(1);
    expect(countSentences('Code like `a.b(). c.d()` counts as one word.')).toBe(1);
    expect(countSentences("Marks horse names use (' . -). Then a second one.")).toBe(2);
    expect(countSentences('Wait... then go. Read https://docs.expo.dev/llms.txt first.')).toBe(2);
  });

  it('counts a sentence that ends inside quotes or brackets', () => {
    expect(countSentences('It says "Done." Then it closes (decision 0030).')).toBe(2);
  });
});

describe('findComments', () => {
  it('finds line, block, doc and JSX comments with their line numbers', () => {
    const source = [
      '// First line.',
      '// Joined line.',
      'const a = 1; /* block */',
      '/**',
      ' * Doc comment.',
      ' */',
      '<View>{/* JSX comment */}</View>',
    ].join('\n');
    expect(findComments(source)).toEqual([
      { line: 1, text: 'First line. Joined line.' },
      { line: 3, text: 'block' },
      { line: 4, text: 'Doc comment.' },
      { line: 7, text: 'JSX comment' },
    ]);
  });

  it('does not treat slashes inside strings as comments', () => {
    expect(findComments("const url = 'https://example.com'; // Real.")).toEqual([
      { line: 1, text: 'Real.' },
    ]);
  });
});

describe('longComments', () => {
  it('reports only comments over 2 sentences', () => {
    const source = '// One. Two.\nconst a = 1;\n/** One. Two. Three. */';
    expect(longComments(source)).toEqual([{ line: 3, text: 'One. Two. Three.', sentences: 3 }]);
  });
});
