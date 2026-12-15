import { loadState } from '@/lib/api/load-state';

import { addPlace } from './add-place';

describe('addPlace', () => {
  it('keeps Add at the top for the first quiet 0.3 seconds of a wait', () => {
    expect(addPlace(loadState({ loaded: false, slow: false, failed: false }), true)).toBe('top');
  });

  it('keeps Add at the top while the shimmer shows', () => {
    expect(addPlace(loadState({ loaded: false, slow: true, failed: false }), true)).toBe('top');
  });

  it('keeps Add at the top when nothing could load', () => {
    expect(addPlace(loadState({ loaded: false, slow: false, failed: true }), true)).toBe('top');
  });

  it('keeps Add at the top when the list has items', () => {
    expect(addPlace(loadState({ loaded: true, slow: false, failed: false }), false)).toBe('top');
  });

  it('moves Add into the note when the list loaded empty', () => {
    expect(addPlace(loadState({ loaded: true, slow: false, failed: false }), true)).toBe('note');
  });

  it('moves Add into the note when a saved empty list could not be refreshed', () => {
    expect(addPlace(loadState({ loaded: true, slow: false, failed: true }), true)).toBe('note');
  });

  it('keeps Add at the top when a saved list with items could not be refreshed', () => {
    expect(addPlace(loadState({ loaded: true, slow: false, failed: true }), false)).toBe('top');
  });
});
