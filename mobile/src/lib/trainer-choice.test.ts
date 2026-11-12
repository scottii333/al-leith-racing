import {
  allState,
  appliedTrainers,
  byLetter,
  getRecentTrainers,
  rememberTrainers,
  resetRecentTrainers,
  toggleTrainer,
  withRecent,
} from './trainer-choice';

describe('choosing trainers', () => {
  it('ticks and unticks one trainer', () => {
    expect(toggleTrainer([], 'burke')).toEqual(['burke']);
    expect(toggleTrainer(['burke', 'watson'], 'burke')).toEqual(['watson']);
  });

  it('shows All as ticked, partly ticked or empty', () => {
    expect(allState([], 14)).toBe('none');
    expect(allState(['burke'], 14)).toBe('some');
    expect(allState(['burke', 'watson'], 2)).toBe('all');
  });

  it('saves every trainer, or none, as "every trainer"', () => {
    expect(appliedTrainers(['burke', 'watson'], 2)).toEqual([]);
    expect(appliedTrainers([], 2)).toEqual([]);
    expect(appliedTrainers(['burke'], 2)).toEqual(['burke']);
  });
});

describe('recent trainers', () => {
  beforeEach(resetRecentTrainers);

  it('keeps the newest first, each once, and at most three', () => {
    expect(withRecent(['burke', 'watson'], ['cintra', 'burke'])).toEqual([
      'cintra',
      'burke',
      'watson',
    ]);
    expect(withRecent(['burke', 'watson', 'cintra'], ['harmash'])).toEqual([
      'harmash',
      'burke',
      'watson',
    ]);
  });

  it('remembers what was chosen, and ignores an empty choice', () => {
    rememberTrainers(['watson']);
    rememberTrainers([]);
    rememberTrainers(['burke']);
    expect(getRecentTrainers()).toEqual(['burke', 'watson']);
  });
});

describe('an A to Z list', () => {
  it('sorts by name and groups under each first letter', () => {
    const names = ['Karl Burke', 'Antonio Cintra', 'Ahmad Bin Harmash', 'Doug Watson'];
    expect(byLetter(names, (name) => name, 'en')).toEqual([
      { letter: 'A', items: ['Ahmad Bin Harmash', 'Antonio Cintra'] },
      { letter: 'D', items: ['Doug Watson'] },
      { letter: 'K', items: ['Karl Burke'] },
    ]);
  });
});
