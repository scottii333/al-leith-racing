import { outcomeOfAdd } from './horse-form-outcome';

describe('outcomeOfAdd', () => {
  it('closes the sheet once our server kept the horse', () => {
    expect(outcomeOfAdd('added')).toEqual({ done: true });
  });

  it('closes the sheet once our server kept the changes to a horse', () => {
    expect(outcomeOfAdd('saved')).toEqual({ done: true });
  });

  it('puts a name our server already has on the Name box, with no save line', () => {
    expect(outcomeOfAdd('duplicate')).toEqual({
      done: false,
      problems: ['duplicate'],
      saveProblem: undefined,
    });
  });

  it.each(['signed-out', 'refused', 'words', 'network', 'unavailable'] as const)(
    'keeps the sheet open and says why when the save failed with %s',
    (problem) => {
      expect(outcomeOfAdd(problem)).toEqual({ done: false, problems: [], saveProblem: problem });
    },
  );
});
