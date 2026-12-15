import { Alert, type AlertButton } from 'react-native';

import { inviteMember } from '@/lib/api/invite-member';

import { detailsOf, failureKey, sendInvite } from './send-invite';

jest.mock('@/lib/api/invite-member', () => ({ inviteMember: jest.fn() }));

const mockInvite = jest.mocked(inviteMember);
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
// Words come back as their keys, so a test can find each button by name.
const t = ((key: string) => key) as unknown as Parameters<typeof sendInvite>[0];
const form = { name: ' Khadija  Ali ', email: ' b@example.com ', role: 'owner' } as const;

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
  it('sends the tidy name and email, and the trainer only for a trainer', () => {
    expect(
      detailsOf({
        name: '  Karl   Burke ',
        email: ' a@example.com ',
        role: 'trainer',
        trainer: 'burke',
      }),
    ).toEqual({
      role: 'trainer',
      trainer: 'burke',
      fullName: 'Karl Burke',
      email: 'a@example.com',
    });
    expect(
      detailsOf({ name: 'Khadija', email: 'b@example.com', role: 'owner', trainer: 'burke' }),
    ).toEqual({ role: 'owner', fullName: 'Khadija', email: 'b@example.com' });
  });

  it('never turns a trainer invite without a trainer into an owner invite', () => {
    expect(() =>
      detailsOf({ name: 'Karl Burke', email: 'a@example.com', role: 'trainer' }),
    ).toThrow();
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
});

describe('failureKey', () => {
  it("says a trainer's 409 may be the email or the trainer", () => {
    expect(failureKey('taken', 'owner')).toBe('taken');
    expect(failureKey('taken', 'trainer')).toBe('takenTrainer');
  });

  it('has words for every other failure', () => {
    expect(failureKey('trainer-unknown', 'trainer')).toBe('trainerUnknown');
    expect(failureKey('signed-out', 'owner')).toBe('signedOut');
    expect(failureKey('refused', 'owner')).toBe('refused');
    expect(failureKey('network', 'owner')).toBe('network');
    expect(failureKey('unavailable', 'owner')).toBe('unavailable');
  });
});
