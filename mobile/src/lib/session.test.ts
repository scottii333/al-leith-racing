import {
  clearOnSignOut,
  endSession,
  getSession,
  isSystemAdmin,
  mayView,
  ownTrainerKey,
  postsUpdates,
  seesAllTrainers,
  startSession,
  type Session,
} from '@/lib/session';

const trainer: Session = { role: 'trainer', trainerKey: 'burke' };
const owner: Session = { role: 'owner' };
const admin: Session = { role: 'system_admin' };

describe('seesAllTrainers', () => {
  it('lets owners and the admin see every trainer', () => {
    expect(seesAllTrainers(owner)).toBe(true);
    expect(seesAllTrainers(admin)).toBe(true);
  });

  it('keeps a trainer to their own things', () => {
    expect(seesAllTrainers(trainer)).toBe(false);
  });
});

describe('isSystemAdmin', () => {
  it('shows the admin tools only to the system admin (R14)', () => {
    expect(isSystemAdmin(admin)).toBe(true);
    expect(isSystemAdmin(owner)).toBe(false);
    expect(isSystemAdmin(trainer)).toBe(false);
    expect(isSystemAdmin(undefined)).toBe(false);
  });
});

describe('ownTrainerKey', () => {
  it('gives the trainer their own place on the team', () => {
    expect(ownTrainerKey(trainer)).toBe('burke');
  });

  it('gives nothing to owners and the admin', () => {
    expect(ownTrainerKey(owner)).toBeUndefined();
    expect(ownTrainerKey(admin)).toBeUndefined();
  });
});

describe('mayView', () => {
  it("lets owners and the admin open any trainer's things", () => {
    expect(mayView(owner, ['watson'])).toBe(true);
    expect(mayView(admin, ['watson'])).toBe(true);
  });

  it('lets a trainer open only their own things, also from a typed link (R3)', () => {
    expect(mayView(trainer, ['burke'])).toBe(true);
    expect(mayView(trainer, ['watson'])).toBe(false);
    expect(mayView(trainer, ['watson', 'burke'])).toBe(true);
  });

  it('refuses everyone who is signed out', () => {
    expect(mayView(undefined, ['burke'])).toBe(false);
  });
});

describe('postsUpdates', () => {
  it('gives trainers the + button for New update', () => {
    expect(postsUpdates(trainer)).toBe(true);
  });

  it('keeps it away from owners and the admin', () => {
    expect(postsUpdates(owner)).toBe(false);
    expect(postsUpdates(admin)).toBe(false);
  });
});

describe('the session store', () => {
  afterEach(endSession);

  it('starts signed out', () => {
    expect(getSession()).toBeUndefined();
  });

  it('remembers who signed in, and forgets them on sign out', () => {
    startSession(owner);
    expect(getSession()).toEqual(owner);
    endSession();
    expect(getSession()).toBeUndefined();
  });

  it("empties the stores of members' things on sign out, so the next person never sees them", () => {
    const clean = jest.fn();
    clearOnSignOut(clean);
    endSession();
    expect(clean).not.toHaveBeenCalled();
    startSession(owner);
    endSession();
    expect(clean).toHaveBeenCalledTimes(1);
  });

  it('empties them too when another account signs in without signing out first (R12)', () => {
    const clean = jest.fn();
    clearOnSignOut(clean);
    startSession({ role: 'owner', userId: 'first' });
    startSession({ role: 'owner', userId: 'second' });
    expect(clean).toHaveBeenCalledTimes(1);
    startSession(trainer);
    expect(clean).toHaveBeenCalledTimes(2);
  });

  it("keeps them when the same person's pass is refreshed", () => {
    const clean = jest.fn();
    clearOnSignOut(clean);
    startSession({ role: 'owner', userId: 'same', fullName: 'A' });
    startSession({ role: 'owner', userId: 'same', fullName: 'B' });
    startSession(trainer);
    startSession(trainer);
    expect(clean).toHaveBeenCalledTimes(1);
  });
});
