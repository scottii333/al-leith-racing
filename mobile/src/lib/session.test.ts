import {
  clearOnSignOut,
  endSession,
  getSession,
  isSystemAdmin,
  mustAgreeToRules,
  mayView,
  ownsAsTrainer,
  ownTrainerId,
  postsUpdates,
  seesAllTrainers,
  startSession,
  type Session,
  updateSession,
} from '@/lib/session';

const trainer: Session = { role: 'trainer', userId: 'acct-karl', fullName: 'Karl Burke' };
const owner: Session = { role: 'owner', userId: 'acct-khadija' };
const admin: Session = { role: 'system_admin', userId: 'acct-admin' };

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

describe('ownTrainerId', () => {
  it('gives the trainer their own account, not a place on the Team page (decision 0063)', () => {
    expect(ownTrainerId(trainer)).toBe('acct-karl');
  });

  it('gives nothing to owners and the admin', () => {
    expect(ownTrainerId(owner)).toBeUndefined();
    expect(ownTrainerId(admin)).toBeUndefined();
  });
});

describe('ownsAsTrainer', () => {
  it('is true only for the trainer whose race it is', () => {
    expect(ownsAsTrainer(trainer, 'acct-karl')).toBe(true);
    expect(ownsAsTrainer(trainer, 'acct-other')).toBe(false);
  });

  it("is false for owners, the admin and nobody, whose ids are not a trainer's", () => {
    expect(ownsAsTrainer(owner, owner.userId)).toBe(false);
    expect(ownsAsTrainer(admin, admin.userId)).toBe(false);
    expect(ownsAsTrainer(undefined, 'acct-karl')).toBe(false);
  });
});

describe('mayView', () => {
  it("lets owners and the admin open any trainer's things", () => {
    expect(mayView(owner, ['watson'])).toBe(true);
    expect(mayView(admin, ['watson'])).toBe(true);
  });

  it('lets a trainer open only their own things, also from a typed link (R3)', () => {
    expect(mayView(trainer, ['acct-karl'])).toBe(true);
    expect(mayView(trainer, ['watson'])).toBe(false);
    expect(mayView(trainer, ['watson', 'acct-karl'])).toBe(true);
  });

  it("keeps a trainer out of the Team page trainers' sample things, even one with the same name", () => {
    expect(mayView(trainer, ['burke'])).toBe(false);
  });

  it('refuses everyone who is signed out', () => {
    expect(mayView(undefined, ['burke'])).toBe(false);
  });
});

describe('mustAgreeToRules (R23)', () => {
  it.each([owner, trainer, admin])(
    'stands in front of the members area for every role ($role)',
    (who) => {
      expect(mustAgreeToRules({ ...who, rulesToAccept: true })).toBe(true);
    },
  );

  it('lets the person in once they agreed, or when our server does not ask', () => {
    expect(mustAgreeToRules({ ...owner, rulesToAccept: false })).toBe(false);
    expect(mustAgreeToRules(owner)).toBe(false);
  });

  it("keeps the person's things when their agreement comes back, as the same person", () => {
    const clean = jest.fn();
    clearOnSignOut(clean);
    startSession({ ...owner, rulesToAccept: true });
    startSession({ ...owner, rulesToAccept: false });
    expect(clean).not.toHaveBeenCalled();
    endSession();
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

  it('empties them when the same account id comes back with another role', () => {
    const clean = jest.fn();
    clearOnSignOut(clean);
    startSession({ role: 'trainer', userId: 'same' });
    startSession({ role: 'owner', userId: 'same' });
    expect(clean).toHaveBeenCalledTimes(1);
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

describe('updateSession', () => {
  afterEach(() => endSession());

  it('changes the photo of the person signed in, keeping everything else', () => {
    startSession(trainer);
    updateSession({ photoUrl: 'https://c.test/p.jpg?s=1' });
    expect(getSession()).toEqual({ ...trainer, photoUrl: 'https://c.test/p.jpg?s=1' });
    updateSession({ photoUrl: undefined });
    expect(getSession()?.photoUrl).toBeUndefined();
  });

  it('does not clear what other people left on this phone, and does nothing when signed out', () => {
    const cleaned = jest.fn();
    clearOnSignOut(cleaned);
    startSession(trainer);
    updateSession({ photoUrl: 'https://c.test/p.jpg' });
    expect(cleaned).not.toHaveBeenCalled();
    endSession();
    cleaned.mockClear();
    updateSession({ photoUrl: 'https://c.test/q.jpg' });
    expect(getSession()).toBeUndefined();
  });
});
