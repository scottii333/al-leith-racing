import { problemAlert } from './problem-words';

const FAILED = 'newPost.postFailed';

describe('problemAlert', () => {
  it('says what failed, then the reason our server gave', () => {
    expect(problemAlert(FAILED, 'refused')).toEqual({
      title: FAILED,
      text: 'saveProblem.refused',
    });
    expect(problemAlert(FAILED, 'network').text).toBe('loadProblem.note');
    expect(problemAlert(FAILED, 'words').text).toBe('saveProblem.words');
  });

  it('gives no second line when a file did not reach storage', () => {
    expect(problemAlert(FAILED, 'upload-failed')).toEqual({ title: FAILED });
  });

  it('does not say "Try again" when the files of today are used up', () => {
    expect(problemAlert(FAILED, 'daily-files')).toEqual({ title: 'saveProblem.dailyFiles' });
  });
});
