import type { ServerHorse } from '@/lib/api/horses';

import { drawHook } from './draw-hook';
import { useHorseView } from './use-horse-view';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const star: ServerHorse = { id: 'h1', key: 'sample-star', name: 'Sample Star', trainers: [] };
const moon: ServerHorse = { id: 'h2', key: 'bare-moon', name: 'Bare Moon', trainers: [] };

describe('useHorseView', () => {
  it.each([
    ["a member's horse", 'sample-star', 'new-star'],
    ["a review account's horse", 'sample-star-r1', 'new-star-r1'],
  ])(
    'keeps showing %s on an open page when a new name gives it a new link',
    async (_, key, now) => {
      let horses = [{ ...star, key }, moon];
      const page = await drawHook(() => useHorseView({ horses, key, slow: false, failed: false }));
      expect(page.now()).toEqual({ show: 'page', horse: horses[0] });
      const renamed = { ...star, key: now, name: 'New Star' };
      horses = [renamed, moon];
      await page.again();
      expect(page.now()).toEqual({ show: 'page', horse: renamed });
      // Removed on our server: the page must not hold on to it.
      horses = [moon];
      await page.again();
      expect(page.now()).toEqual({ show: 'not-found' });
      await page.close();
    },
  );

  it('follows the link when the same page is given another one', async () => {
    let key = 'sample-star';
    const horses = [star, moon];
    const page = await drawHook(() => useHorseView({ horses, key, slow: false, failed: false }));
    key = 'bare-moon';
    await page.again();
    expect(page.now()).toEqual({ show: 'page', horse: moon });
    key = 'someone-elses';
    await page.again();
    expect(page.now()).toEqual({ show: 'not-found' });
    await page.close();
  });
});
