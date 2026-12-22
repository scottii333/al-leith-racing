import { FOREGROUND_BEHAVIOR } from './foreground';

describe('FOREGROUND_BEHAVIOR', () => {
  it('shows a push while the app is open, quietly', () => {
    expect(FOREGROUND_BEHAVIOR.shouldShowBanner).toBe(true);
    expect(FOREGROUND_BEHAVIOR.shouldShowList).toBe(true);
    expect(FOREGROUND_BEHAVIOR.shouldPlaySound).toBe(false);
    expect(FOREGROUND_BEHAVIOR.shouldSetBadge).toBe(false);
  });
});
