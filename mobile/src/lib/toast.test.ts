import { getToast, hideToast, showToast, TOAST_MS } from '@/lib/toast';

beforeEach(() => {
  jest.useFakeTimers();
  hideToast();
});

afterEach(() => jest.useRealTimers());

describe('showToast', () => {
  it('shows the words, then hides them on its own after the set time', () => {
    showToast('Name saved');
    expect(getToast()?.text).toBe('Name saved');
    jest.advanceTimersByTime(TOAST_MS - 1);
    expect(getToast()?.text).toBe('Name saved');
    jest.advanceTimersByTime(1);
    expect(getToast()).toBeUndefined();
  });

  it('is a done toast unless it says it is a problem', () => {
    showToast('Name saved');
    expect(getToast()?.tone).toBe('done');
    showToast('Like not saved. Try again.', 'problem');
    expect(getToast()?.tone).toBe('problem');
  });

  it('lets a new toast replace the last one, with its own full time', () => {
    showToast('Horse added');
    const first = getToast()?.id;
    jest.advanceTimersByTime(TOAST_MS - 100);
    showToast('Race added');
    expect(getToast()?.text).toBe('Race added');
    expect(getToast()?.id).not.toBe(first);
    jest.advanceTimersByTime(TOAST_MS - 1);
    expect(getToast()?.text).toBe('Race added');
    jest.advanceTimersByTime(1);
    expect(getToast()).toBeUndefined();
  });

  it('hides at once when tapped, and a later timer does not bring it back', () => {
    showToast('Name saved');
    hideToast();
    expect(getToast()).toBeUndefined();
    jest.advanceTimersByTime(TOAST_MS);
    expect(getToast()).toBeUndefined();
  });
});
