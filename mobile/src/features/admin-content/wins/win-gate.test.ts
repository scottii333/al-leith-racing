import { winGateView } from './win-gate-view';

const ask = {
  adding: false,
  id: 'w1',
  loaded: false,
  found: false,
  slow: false,
  failed: false,
};

describe('winGateView', () => {
  it('shows the editor once the win is known, or at once for Add win', () => {
    expect(winGateView({ ...ask, loaded: true, found: true })).toBe('editor');
    expect(winGateView({ ...ask, adding: true, id: undefined, loaded: true })).toBe('editor');
  });

  it('says not found for an id that is not one, or one our server does not list', () => {
    expect(winGateView({ ...ask, id: undefined })).toBe('not-found');
    expect(winGateView({ ...ask, loaded: true })).toBe('not-found');
  });

  it('shows the problem, the shapes after 0.3 seconds, and nothing before', () => {
    expect(winGateView({ ...ask, failed: true })).toBe('problem');
    expect(winGateView({ ...ask, slow: true })).toBe('shimmer');
    expect(winGateView(ask)).toBe('quiet');
    expect(winGateView({ ...ask, adding: true, id: undefined, failed: true })).toBe('problem');
  });
});
