import { pullDownControl } from './pull-down';

describe('pullDownControl', () => {
  it('gives a page without a pull-down no spinner', () => {
    expect(pullDownControl(undefined)).toBeUndefined();
  });

  it('shows the spinner while pulled and asks again on a pull', () => {
    const onRefresh = jest.fn();
    const control = pullDownControl({ pulled: true, onRefresh, failed: false });
    expect(control?.props.refreshing).toBe(true);
    control?.props.onRefresh();
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
