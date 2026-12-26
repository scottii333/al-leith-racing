import { shouldMarkRead, type VisitMoment } from './mark-read';

const OPENED = 1_000;
const visit = (change: Partial<VisitMoment> = {}): VisitMoment => ({
  onScreen: true,
  anyUnread: true,
  fetching: false,
  failed: false,
  answeredAt: OPENED + 50,
  openedAt: OPENED,
  ...change,
});

describe('shouldMarkRead', () => {
  it('marks once this visit’s answer is on screen and something is unread', () => {
    expect(shouldMarkRead(visit())).toBe(true);
  });

  it('waits while the list is under another page, another tab or the lock screen', () => {
    expect(shouldMarkRead(visit({ onScreen: false }))).toBe(false);
  });

  it('does not mark a saved copy from before this visit, which could hide new notices', () => {
    expect(shouldMarkRead(visit({ answeredAt: OPENED - 1 }))).toBe(false);
  });

  it('waits while the list is being asked for again', () => {
    expect(shouldMarkRead(visit({ fetching: true }))).toBe(false);
  });

  it('does not mark after a failed ask, since the rows may be out of date', () => {
    expect(shouldMarkRead(visit({ failed: true }))).toBe(false);
  });

  it('has nothing to mark when nothing is unread', () => {
    expect(shouldMarkRead(visit({ anyUnread: false }))).toBe(false);
  });

  it('marks again for a later answer in the same visit, such as after a pull down', () => {
    expect(shouldMarkRead(visit({ answeredAt: OPENED + 9_000 }))).toBe(true);
  });
});
