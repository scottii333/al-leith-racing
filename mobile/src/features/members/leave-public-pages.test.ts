import { leavePublicPages } from './leave-public-pages';

function stack(canGoBack: boolean) {
  return { canGoBack: () => canGoBack, goBack: jest.fn() };
}

describe('leavePublicPages', () => {
  it('closes the public pages through their stack, so a chosen Team or Wins tab does not matter', () => {
    const rootStack = stack(true);
    const replace = jest.fn();
    leavePublicPages({ rootStack, replace });
    expect(rootStack.goBack).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
  });

  it('opens Updates when nothing is under the public pages', () => {
    const rootStack = stack(false);
    const replace = jest.fn();
    leavePublicPages({ rootStack, replace });
    expect(replace).toHaveBeenCalledWith('/members/home');
    expect(rootStack.goBack).not.toHaveBeenCalled();
  });

  it('opens Updates when the stack is not known', () => {
    const replace = jest.fn();
    leavePublicPages({ rootStack: undefined, replace });
    expect(replace).toHaveBeenCalledWith('/members/home');
  });
});
