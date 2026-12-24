import { linkInTab } from './link-tab';

describe('linkInTab', () => {
  it('opens a horse in the Horses tab', () => {
    expect(linkInTab('/members/horse/zaaher')).toBe('/members/(horses)/horse/zaaher');
    expect(linkInTab('/members/horses')).toBe('/members/(horses)/horses');
  });

  it('opens Races and one race in the Races tab', () => {
    expect(linkInTab('/members/races')).toBe('/members/(races)/races');
    expect(linkInTab('/members/race/r1')).toBe('/members/(races)/race/r1');
  });

  it('opens the trainers list (and its old address) in the Trainers tab', () => {
    expect(linkInTab('/members/trainers')).toBe('/members/(trainers)/trainers');
    expect(linkInTab('/members/community')).toBe('/members/(trainers)/community');
  });

  it('opens the settings pages in the Account tab', () => {
    for (const page of ['account', 'settings', 'language', 'contact', 'change-password']) {
      expect(linkInTab(`/members/${page}`)).toBe(`/members/(account)/${page}`);
    }
    expect(linkInTab('/members/edit-profile')).toBe('/members/(account)/edit-profile');
    expect(linkInTab('/members/admin-members')).toBe('/members/(account)/admin-members');
    expect(linkInTab('/members/admin-reports')).toBe('/members/(account)/admin-reports');
    expect(linkInTab('/members/admin-report/abc')).toBe('/members/(account)/admin-report/abc');
    expect(linkInTab('/members/admin-member/burke')).toBe('/members/(account)/admin-member/burke');
    expect(linkInTab('/members/admin-delete/burke')).toBe('/members/(account)/admin-delete/burke');
    expect(linkInTab('/members/admin-record')).toBe('/members/(account)/admin-record');
  });

  it('keeps the whole link around the page: scheme, key and query', () => {
    expect(linkInTab('alleithracing:///members/horse/zaaher?from=web')).toBe(
      'alleithracing:///members/(horses)/horse/zaaher?from=web',
    );
    expect(linkInTab('alleithracing://members/settings')).toBe(
      'alleithracing://members/(account)/settings',
    );
  });

  it('leaves Updates pages, a named tab and public pages alone', () => {
    for (const path of [
      '/members/post/p1',
      '/members/member/burke',
      '/members/notifications',
      '/members/home',
      '/members/(home)/horse/zaaher',
      '/win/w1',
      '/trainer/burke',
      '/',
    ]) {
      expect(linkInTab(path)).toBe(path);
    }
  });

  it('does not mistake a longer word for a page', () => {
    expect(linkInTab('/members/horsesx')).toBe('/members/horsesx');
  });
});
