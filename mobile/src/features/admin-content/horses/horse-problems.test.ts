import { horseProblems } from './horse-problems';

describe('horseProblems', () => {
  it('puts a taken name under the Name box and not in the top line', () => {
    expect(horseProblems('name_taken', false)).toEqual({
      nameWords: 'adminContent.problems.nameTaken.horse',
      line: undefined,
    });
  });

  it('keeps "someone changed this" out of the line, since it is an alert', () => {
    expect(horseProblems('conflict', false)).toEqual({ nameWords: undefined, line: undefined });
  });

  it('puts a wrong name under the box', () => {
    expect(horseProblems(undefined, true)).toEqual({
      nameWords: 'addHorse.errors.name',
      line: undefined,
    });
  });

  it('shows every other reason in the top line', () => {
    expect(horseProblems('horse_in_use', false).line).toBe('horse_in_use');
    expect(horseProblems('network', false).line).toBe('network');
    expect(horseProblems(undefined, false)).toEqual({ nameWords: undefined, line: undefined });
  });
});
