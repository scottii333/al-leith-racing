import { loadState } from '@/lib/api/load-state';

describe('loadState', () => {
  it('shows nothing for the first moment of a wait', () => {
    expect(loadState({ loaded: false, slow: false, failed: false })).toBe('quiet');
  });

  it('shows the shimmer while it must show, even once the answer is in', () => {
    expect(loadState({ loaded: false, slow: true, failed: false })).toBe('shimmer');
    expect(loadState({ loaded: true, slow: true, failed: false })).toBe('shimmer');
  });

  it('shows the content once loaded', () => {
    expect(loadState({ loaded: true, slow: false, failed: false })).toBe('ready');
  });

  it('keeps a saved copy on screen when a refresh fails', () => {
    expect(loadState({ loaded: true, slow: false, failed: true })).toBe('ready');
  });

  it('shows the problem when nothing could load', () => {
    expect(loadState({ loaded: false, slow: false, failed: true })).toBe('problem');
  });
});
