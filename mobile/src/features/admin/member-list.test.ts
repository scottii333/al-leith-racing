import {
  type AdminMember,
  filterMembers,
  findAdminMember,
  getAdminMembers,
  isSelf,
  sectionMembers,
} from './member-list';

const nameOf = (member: AdminMember) =>
  member.key === 'me' ? 'Angel Scott' : `Trainer ${member.key}`;

describe('getAdminMembers', () => {
  it('lists the admin and every trainer on the team, each once', () => {
    const members = getAdminMembers();
    expect(members[0]).toEqual({ key: 'me', kind: 'system_admin' });
    expect(members.filter((member) => member.kind === 'trainer')).toHaveLength(14);
  });
});

describe('findAdminMember', () => {
  it('finds the admin and trainers, and nothing for anything else in a link', () => {
    expect(findAdminMember('me')).toEqual({ key: 'me', kind: 'system_admin' });
    expect(findAdminMember('burke')).toEqual({ key: 'burke', kind: 'trainer' });
    expect(findAdminMember('nobody')).toBeUndefined();
    expect(findAdminMember(['burke'])).toBeUndefined();
    expect(findAdminMember(undefined)).toBeUndefined();
  });
});

describe('filterMembers', () => {
  const members = getAdminMembers();

  it('keeps one kind of account, A to Z', () => {
    const trainers = filterMembers(members, 'trainer', '', nameOf);
    expect(trainers.every((member) => member.kind === 'trainer')).toBe(true);
    const names = trainers.map(nameOf);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(filterMembers(members, 'owner', '', nameOf)).toEqual([]);
  });

  it('matches the words typed against the name', () => {
    expect(filterMembers(members, 'all', 'angel', nameOf)).toEqual([
      { key: 'me', kind: 'system_admin' },
    ]);
    expect(filterMembers(members, 'all', 'burke', nameOf)).toEqual([
      { key: 'burke', kind: 'trainer' },
    ]);
  });
});

describe('sectionMembers', () => {
  it('puts the admin first and leaves out empty sections', () => {
    const sections = sectionMembers(getAdminMembers());
    expect(sections.map(({ section }) => section)).toEqual(['system_admin', 'trainer']);
  });
});

describe('isSelf', () => {
  it('is true only for the signed-in admin', () => {
    expect(isSelf({ key: 'me', kind: 'system_admin' })).toBe(true);
    expect(isSelf({ key: 'burke', kind: 'trainer' })).toBe(false);
  });
});
