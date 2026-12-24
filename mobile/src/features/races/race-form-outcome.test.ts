import { outcomeOfRaceAdd } from './race-form-outcome';

describe('outcomeOfRaceAdd', () => {
  it('closes the sheet once our server kept the race', () => {
    expect(outcomeOfRaceAdd('added')).toEqual({ done: true });
  });

  it('closes the sheet once our server kept an edit', () => {
    expect(outcomeOfRaceAdd('saved')).toEqual({ done: true });
  });

  it('says the race is already added, with no box turned red', () => {
    expect(outcomeOfRaceAdd('duplicate')).toEqual({ done: false, problems: [], line: 'duplicate' });
  });

  it('asks for another horse when our server does not know this one', () => {
    expect(outcomeOfRaceAdd('horse-not-found')).toEqual({
      done: false,
      problems: ['horse'],
      line: undefined,
    });
  });

  it.each(['signed-out', 'refused', 'words', 'network', 'unavailable'] as const)(
    'keeps the sheet open and says why when the save failed with %s',
    (problem) => {
      expect(outcomeOfRaceAdd(problem)).toEqual({ done: false, problems: [], line: problem });
    },
  );
});
