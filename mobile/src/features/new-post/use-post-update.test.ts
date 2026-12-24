import { getToast, hideToast } from '@/lib/toast';

import { endPosted } from './use-post-update';

jest.mock('@/lib/post-update', () => ({}));
jest.mock('@/hooks/use-close-page', () => ({}));

describe('endPosted', () => {
  afterEach(hideToast);

  it('takes the hold on Back off before it is let go, the toast shows and the page closes', () => {
    const steps: string[] = [];
    const step = (name: string) => () => {
      steps.push(getToast() ? `${name}, with the toast` : name);
    };
    endPosted('Update posted', {
      stopHolding: step('stop holding'),
      allowLeaving: step('allow leaving'),
      close: step('close'),
    });

    expect(steps).toEqual(['stop holding', 'allow leaving', 'close, with the toast']);
    expect(getToast()?.text).toBe('Update posted');
  });
});
