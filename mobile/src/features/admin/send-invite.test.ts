import { Alert, type AlertButton } from 'react-native';

import { inviteMember } from '@/lib/api/invite-member';

import { detailsOf, failureKey, sendInvite } from './send-invite';

jest.mock('@/lib/api/invite-member', () => ({ inviteMember: jest.fn() }));

const mockInvite = jest.mocked(inviteMember);
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
// Words come back as their keys, so a test can find each button by name.
const t = ((key: string) => key) as unknown as Parameters<typeof sendInvite>[0];
const form = {
  name: ' Khadija  Ali ',
  email: ' b@example.com ',
  role: 'owner',
  isReview: false,
} as const;

/** Taps a button on the alert shown at that place in the order. */
function tap(alertIndex: number, text: string) {
  const buttons = (alert.mock.calls[alertIndex]?.[2] ?? []) as AlertButton[];
  const button = buttons.find((item) => item.text === text);
  if (!button?.onPress) throw new Error(`No "${text}" button on alert ${alertIndex}`);
  button.onPress();
}

beforeEach(() => {
  alert.mockClear();
  mockInvite.mockReset();
});

describe('detailsOf', () => {
  it('sends the role with the tidy name and email', () => {
    expect(
      detailsOf({ ...form, name: '  Karl   Burke ', email: ' a@example.com ', role: 'trainer' }),
    ).toEqual({ role: 'trainer', fullName: 'Karl Burke', email: 'a@example.com' });
    expect(detailsOf(form)).toEqual({
      role: 'owner',
      fullName: 'Khadija Ali',
      email: 'b@example.com',
    });
  });

  it('marks a review account only when the switch is on', () => {
    expect(detailsOf(form)).not.toHaveProperty('isReview');
    expect(detailsOf({ ...form, isReview: true })).toMatchObject({ isReview: true });
  });
});

describe('sendInvite', () => {
  it('shows the email once more and sends nothing on Cancel', async () => {
    const done = jest.fn();
    const sending = sendInvite(t, form, done);
    expect(alert.mock.calls[0]?.[0]).toBe('admin.inviteSheet.confirm');
    tap(0, 'admin.cancel');
    await sending;
    expect(mockInvite).not.toHaveBeenCalled();
    expect(done).not.toHaveBeenCalled();
  });

  it('says in the question that it is a review account, and only then', async () => {
    const plain = sendInvite(t, form, jest.fn());
    expect(alert.mock.calls[0]?.[1]).toBe('admin.inviteSheet.confirmNote');
    tap(0, 'admin.cancel');
    await plain;
    const review = sendInvite(t, { ...form, isReview: true }, jest.fn());
    expect(alert.mock.calls[1]?.[1]).toContain('admin.inviteSheet.confirmReview');
    tap(1, 'admin.cancel');
    await review;
  });

  it('sends nothing when the question is dismissed', async () => {
    const sending = sendInvite(t, form, jest.fn());
    expect(alert.mock.calls[0]?.[3]?.onDismiss).toBeDefined();
    alert.mock.calls[0]?.[3]?.onDismiss?.();
    await sending;
    expect(mockInvite).not.toHaveBeenCalled();
  });

  it('sends the tidy details, and closes the sheet only after OK on "Invite sent"', async () => {
    mockInvite.mockResolvedValue('sent');
    const done = jest.fn();
    const sending = sendInvite(t, form, done);
    tap(0, 'admin.inviteSheet.send');
    await sending;
    expect(mockInvite).toHaveBeenCalledWith({
      role: 'owner',
      fullName: 'Khadija Ali',
      email: 'b@example.com',
    });
    expect(alert.mock.calls[1]?.[0]).toBe('admin.inviteSheet.sent');
    expect(done).not.toHaveBeenCalled();
    tap(1, 'admin.ok');
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('says a normal account was made and must go, never "Invite sent", when the mark was lost', async () => {
    mockInvite.mockResolvedValue('not-review');
    const done = jest.fn();
    const sending = sendInvite(t, { ...form, isReview: true }, done);
    tap(0, 'admin.inviteSheet.send');
    await sending;
    expect(alert).toHaveBeenCalledTimes(2);
    expect(alert.mock.calls[1]?.slice(0, 2)).toEqual([
      'admin.inviteSheet.notReview',
      'admin.inviteSheet.notReviewNote',
    ]);
    // The account is in Members now, so OK closes the sheet and the admin can delete it there.
    tap(1, 'admin.ok');
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('says why a failed invite failed, and keeps the sheet open', async () => {
    mockInvite.mockResolvedValue('taken');
    const done = jest.fn();
    const sending = sendInvite(t, form, done);
    tap(0, 'admin.inviteSheet.send');
    await sending;
    expect(alert.mock.calls[1]?.[0]).toBe('admin.inviteSheet.errors.taken');
    // Its only button just closes the message, so the admin can fix the email and send again.
    expect(alert.mock.calls[1]?.[2]).toEqual([{ text: 'admin.ok' }]);
    expect(done).not.toHaveBeenCalled();
  });

  it('sends through the invite it is given, the one that refreshes the Members list', async () => {
    const invite = jest.fn().mockResolvedValue('sent');
    const sending = sendInvite(t, form, jest.fn(), invite);
    tap(0, 'admin.inviteSheet.send');
    await sending;
    expect(invite).toHaveBeenCalledTimes(1);
    expect(mockInvite).not.toHaveBeenCalled();
  });

  it('blames the email when a trainer invite comes back taken, never a Team page link', async () => {
    mockInvite.mockResolvedValue('taken');
    const sending = sendInvite(t, { ...form, role: 'trainer' }, jest.fn());
    tap(0, 'admin.inviteSheet.send');
    await sending;
    expect(alert.mock.calls[1]?.[0]).toBe('admin.inviteSheet.errors.taken');
  });
});

describe('failureKey', () => {
  it('has words for every failure; a 409 is always the email', () => {
    expect(failureKey('taken')).toBe('taken');
    expect(failureKey('signed-out')).toBe('signedOut');
    expect(failureKey('refused')).toBe('refused');
    expect(failureKey('network')).toBe('network');
    expect(failureKey('unavailable')).toBe('unavailable');
  });
});
