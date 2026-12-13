import { tabIcon } from './tab-icons';

describe('tabIcon', () => {
  it('shows the 3D pictures in their own colours, so the bar never tints them', () => {
    expect(tabIcon('home', 'light').renderingMode).toBe('original');
  });

  it('gives each theme its own pictures, and a different one for the chosen tab', () => {
    const light = tabIcon('horses', 'light').src;
    const dark = tabIcon('horses', 'dark').src;
    expect(light.selected).not.toEqual(light.default);
    expect(dark.selected).not.toEqual(light.selected);
  });
});
