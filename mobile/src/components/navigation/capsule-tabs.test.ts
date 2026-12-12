import { pressTab, visibleRoutes } from './capsule-tabs';

describe('visibleRoutes', () => {
  const routes = [{ key: 'home' }, { key: 'new-update' }, { key: 'trainers' }, { key: 'account' }];

  it('leaves out hidden tabs and keeps the order', () => {
    expect(visibleRoutes(routes, (key) => key === 'trainers')).toEqual([
      { key: 'home' },
      { key: 'new-update' },
      { key: 'account' },
    ]);
  });

  it('keeps every tab when none is hidden', () => {
    expect(visibleRoutes(routes, () => false)).toHaveLength(4);
  });
});

describe('pressTab', () => {
  it('switches to a tab that is not chosen', () => {
    const navigate = jest.fn();
    pressTab({ focused: false, emitPress: () => false, navigate });
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('stays put on the tab that is already chosen', () => {
    const navigate = jest.fn();
    pressTab({ focused: true, emitPress: () => false, navigate });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('stays put when the tab handles the tap itself, like the trainers +', () => {
    const navigate = jest.fn();
    const emitPress = jest.fn(() => true);
    pressTab({ focused: false, emitPress, navigate });
    expect(emitPress).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });
});
