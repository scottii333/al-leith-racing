import type { Session } from '@/lib/session';

import {
  mayReportComment,
  mayReportMember,
  mayReportUpdate,
  reportedThing,
  shownName,
} from './report-target';

const ID = '01900000-0000-7000-8000-0000000000a1';
const ME = '01900000-0000-7000-8000-0000000000b1';
const owner: Session = { role: 'owner', userId: ME };
const trainer: Session = { role: 'trainer', userId: ME };
const admin: Session = { role: 'system_admin', userId: ME };

describe('who may report', () => {
  it('lets only an owner report an update', () => {
    expect(mayReportUpdate(owner)).toBe(true);
    expect(mayReportUpdate(trainer)).toBe(false);
    expect(mayReportUpdate(admin)).toBe(false);
    expect(mayReportUpdate(undefined)).toBe(false);
  });

  it('lets owners and trainers report an account, never their own, and not the admin or nobody', () => {
    expect(mayReportMember(owner, ID)).toBe(true);
    expect(mayReportMember(trainer, ID)).toBe(true);
    expect(mayReportMember(owner, ME)).toBe(false);
    expect(mayReportMember(admin, ID)).toBe(false);
    expect(mayReportMember(undefined, ID)).toBe(false);
  });
});

describe('who may report a comment', () => {
  it('lets owners and trainers report someone else, never their own, and not the admin or nobody', () => {
    expect(mayReportComment(owner, ID)).toBe(true);
    expect(mayReportComment(trainer, ID)).toBe(true);
    expect(mayReportComment(owner, ME)).toBe(false);
    expect(mayReportComment(admin, ID)).toBe(false);
    expect(mayReportComment(undefined, ID)).toBe(false);
  });

  it("never offers the system admin's comment, and keeps the old behaviour when the role is unknown", () => {
    expect(mayReportComment(owner, ID, 'system_admin')).toBe(false);
    expect(mayReportComment(trainer, ID, 'system_admin')).toBe(false);
    expect(mayReportComment(owner, ID, 'owner')).toBe(true);
    expect(mayReportComment(trainer, ID, 'trainer')).toBe(true);
    expect(mayReportComment(owner, ID, undefined)).toBe(true);
  });
});

describe('reportedThing', () => {
  it('reads the kind and id of a link for someone who may report it', () => {
    expect(reportedThing('update', ID, owner)).toEqual({ kind: 'update', id: ID });
    expect(reportedThing('member', ID, trainer)).toEqual({ kind: 'member', id: ID });
    expect(reportedThing('comment', ID, trainer)).toEqual({ kind: 'comment', id: ID });
  });

  it('gives nothing for a made-up id or kind, or for someone who may not report it', () => {
    expect(reportedThing('update', '../members', owner)).toBeUndefined();
    expect(reportedThing('horse', ID, owner)).toBeUndefined();
    expect(reportedThing('comment', ID, admin)).toBeUndefined();
    expect(reportedThing(undefined, ID, owner)).toBeUndefined();
    expect(reportedThing('update', ID, trainer)).toBeUndefined();
    expect(reportedThing('member', ME, owner)).toBeUndefined();
    expect(reportedThing('member', ID, undefined)).toBeUndefined();
  });
});

describe('shownName', () => {
  it('drops control and direction characters and cuts a long name at 80 characters', () => {
    expect(shownName('Karl\u202E Burke\n')).toBe('Karl Burke');
    expect(shownName('a'.repeat(200))).toHaveLength(80);
    expect(shownName('\u0000 ')).toBeUndefined();
    expect(shownName(undefined)).toBeUndefined();
  });
});
