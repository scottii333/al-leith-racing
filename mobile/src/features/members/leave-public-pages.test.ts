import { leavePublicPages } from './leave-public-pages';

function navigator(canGoBack: boolean) {
  return { canGoBack: () => canGoBack, back: jest.fn(), replace: jest.fn() };
}

describe('leavePublicPages', () => {
  it('goes back to the members tab the person left', () => {
    const nav = navigator(true);
    leavePublicPages(nav);
    expect(nav.back).toHaveBeenCalledTimes(1);
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it('opens Updates when there is nothing to go back to', () => {
    const nav = navigator(false);
    leavePublicPages(nav);
    expect(nav.replace).toHaveBeenCalledWith('/members/home');
    expect(nav.back).not.toHaveBeenCalled();
  });
});
