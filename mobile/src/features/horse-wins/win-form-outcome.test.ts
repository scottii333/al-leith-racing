import type { SaveWinResult } from '@/lib/api/horse-win-save';

import { outcomeOfWinSave } from './win-form-outcome';

describe('outcomeOfWinSave', () => {
  it('closes the sheet when our server kept the win', () => {
    expect(outcomeOfWinSave('saved')).toEqual({ done: true });
  });

  it('keeps the boxes and says the win is already there on a 409', () => {
    expect(outcomeOfWinSave('duplicate')).toEqual({ done: false, line: 'duplicate' });
  });

  it("keeps the boxes and gives our server's reason for any other answer", () => {
    const reasons: SaveWinResult[] = ['signed-out', 'refused', 'words', 'network', 'unavailable'];
    reasons.forEach((reason) => {
      expect(outcomeOfWinSave(reason)).toEqual({ done: false, line: reason });
    });
  });

  it('reads a horse or win that is gone as a refusal', () => {
    expect(outcomeOfWinSave('not-found')).toEqual({ done: false, line: 'refused' });
  });
});
