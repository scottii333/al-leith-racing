import { showTrainersRow } from './trainers-row';

describe('showTrainersRow', () => {
  it('shows while the updates load or are ready', () => {
    expect(showTrainersRow('ready', false)).toBe(true);
    expect(showTrainersRow('shimmer', false)).toBe(true);
    expect(showTrainersRow('quiet', false)).toBe(true);
  });

  it('hides when the updates could not load', () => {
    expect(showTrainersRow('problem', false)).toBe(false);
  });

  it('hides while a filter or search is on', () => {
    expect(showTrainersRow('ready', true)).toBe(false);
  });
});
