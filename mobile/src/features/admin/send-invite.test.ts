import { detailsOf, failureKey } from './send-invite';

jest.mock('@/lib/api/invite-member', () => ({ inviteMember: jest.fn() }));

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
