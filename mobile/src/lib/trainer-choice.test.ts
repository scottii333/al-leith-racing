import { appliedTrainers, toggleTrainer } from './trainer-choice';

describe('choosing trainers', () => {
  it('ticks and unticks one trainer', () => {
    expect(toggleTrainer([], 'burke')).toEqual(['burke']);
    expect(toggleTrainer(['burke', 'watson'], 'burke')).toEqual(['watson']);
  });

  it('saves every trainer, or none, as "every trainer"', () => {
    expect(appliedTrainers(['burke', 'watson'], 2)).toEqual([]);
    expect(appliedTrainers([], 2)).toEqual([]);
    expect(appliedTrainers(['burke'], 2)).toEqual(['burke']);
  });
});
