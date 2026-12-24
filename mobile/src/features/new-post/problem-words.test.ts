import { problemWords } from './problem-words';

describe('problemWords', () => {
  it('gives the words for each reason our server can give', () => {
    expect(problemWords('refused')).toBe('saveProblem.refused');
    expect(problemWords('network')).toBe('loadProblem.note');
    expect(problemWords('words')).toBe('saveProblem.words');
  });

  it('gives no second line when a file did not reach storage', () => {
    expect(problemWords('upload-failed')).toBeUndefined();
  });
});
