import { translate } from '@/i18n';
import type { AdminReport, ReportTarget } from '@/lib/api/admin-reports-read';

import {
  accessPerson,
  allowedActions,
  closeOutcome,
  closeProblemKey,
  doneKey,
  firstLine,
  othersAboutSame,
  reportHeadline,
  reportListItems,
  reportOverline,
  reportView,
} from './report-list';

const UPDATE = '01900000-0000-7000-8000-0000000000a1';
const KHADIJA = { id: '01900000-0000-7000-8000-0000000000b1', fullName: 'Khadija' };
const KARL = { id: '01900000-0000-7000-8000-0000000000b2', fullName: 'Karl Burke' };
const ADMIN = { id: '01900000-0000-7000-8000-0000000000b3', fullName: 'App Dev' };

const update: ReportTarget = {
  kind: 'update',
  id: UPDATE,
  trainer: KARL,
  horse: 'Miss Yechance',
  hidden: false,
};
const comment: ReportTarget = {
  kind: 'comment',
  id: '01900000-0000-7000-8000-0000000000c1',
  updateId: UPDATE,
  author: KHADIJA,
  body: 'First line\nsecond line',
  hidden: false,
};
const member: ReportTarget = { kind: 'member', ...KARL, role: 'trainer', status: 'active' };

const report = (n: number, target: ReportTarget = update, closed = false): AdminReport => ({
  id: `01900000-0000-7000-8000-0000000000d${n}`,
  reason: 'spam',
  createdAt: '2026-12-16T09:30:00.000Z',
  reporter: KHADIJA,
  target,
  ...(closed ? { closed: { action: 'no_action', by: ADMIN, at: '2026-12-17T08:00:00.000Z' } } : {}),
});

const say = (key: string, values?: Record<string, string>) =>
  values ? `${key} ${JSON.stringify(values)}` : key;

describe('reportListItems', () => {
  it('puts Open, then Closed, each with its first and last report marked', () => {
    const items = reportListItems([report(1), report(2, comment, true), report(3)]);
    expect(items.map((item) => (item.type === 'section' ? item.section : item.report.id))).toEqual([
      'open',
      report(1).id,
      report(3).id,
      'closed',
      report(2).id,
    ]);
    expect(items[1]).toMatchObject({ first: true, last: false });
    expect(items[2]).toMatchObject({ first: false, last: true });
    expect(items[3]).toMatchObject({ type: 'section', first: false });
  });

  it('leaves an empty group out', () => {
    expect(reportListItems([])).toEqual([]);
    expect(reportListItems([report(1)])[0]).toEqual({
      type: 'section',
      section: 'open',
      first: true,
    });
  });
});

describe('the words of a row', () => {
  it('shows a comment’s first line only', () => {
    expect(firstLine('One\nTwo')).toBe('One…');
    expect(firstLine('  One  ')).toBe('One');
  });

  it('names whose update or comment it is, or the account', () => {
    expect(reportOverline(update, say)).toBe('reportSheet.updateBy {"name":"Karl Burke"}');
    expect(reportHeadline(update, say)).toBe('Miss Yechance');
    expect(reportHeadline({ ...update, horse: undefined }, say)).toBe('newPost.noHorse');
    expect(reportHeadline(comment, say)).toBe('adminReports.quote {"text":"First line…"}');
    expect(reportHeadline(member, say)).toBe('Karl Burke');
  });
});

describe('the decision', () => {
  it('takes access from the update’s trainer, the comment’s writer or the account', () => {
    expect(accessPerson(update)).toEqual(KARL);
    expect(accessPerson(comment)).toEqual(KHADIJA);
    expect(accessPerson(member)).toEqual(KARL);
  });

  it('offers no Remove content for an account, as our server refuses it', () => {
    expect(allowedActions(member)).toEqual(['remove_access', 'no_action']);
    expect(allowedActions(update)).toEqual(['remove_content', 'remove_access', 'no_action']);
  });

  it('says what was done', () => {
    expect(doneKey(comment, 'remove_content')).toBe('adminReports.done.commentRemoved');
    expect(doneKey(update, 'remove_content')).toBe('adminReports.done.updateRemoved');
    expect(doneKey(member, 'remove_access')).toBe('adminReports.done.accessRemoved');
    expect(doneKey(update, 'no_action')).toBe('adminReports.done.reportClosed');
  });

  it('goes back after a close, without a toast when someone closed it first', () => {
    expect(closeOutcome('closed')).toEqual({ back: true, toast: true });
    expect(closeOutcome('already-closed')).toEqual({ back: true, toast: false });
    expect(closeOutcome('gone')).toEqual({ back: false, gone: true });
    expect(closeOutcome('network')).toEqual({ back: false, problem: 'network' });
  });
});

describe('a close that did not go through', () => {
  it('says why in an alert, with words in both languages', () => {
    const problems = ['signed-out', 'refused', 'network', 'unavailable'] as const;
    const keys = [
      closeProblemKey({ back: false, gone: true }),
      ...problems.map((problem) => closeProblemKey({ back: false, problem })),
    ];
    expect(keys[0]).toBe('reportSheet.notFound');
    for (const language of ['en', 'ar'] as const) {
      expect(translate(language, 'adminReports.cantClose')).not.toBe('adminReports.cantClose');
      for (const key of keys) expect(translate(language, key)).not.toBe(key);
    }
  });

  it('says who closed a report and never when', () => {
    expect(translate('en', 'adminReports.closedBy', { name: 'Angel Scott De Leon' })).toBe(
      'Closed by Angel Scott De Leon',
    );
  });
});

describe('othersAboutSame', () => {
  it('counts the other open reports about the same thing once every open one is known', () => {
    const list = [report(1), report(2), report(3, comment), report(4, update, true)];
    expect(othersAboutSame(list[0]!, list, false)).toBe(1);
    expect(othersAboutSame(report(1), [report(1), report(2)], false)).toBeUndefined();
    expect(othersAboutSame(report(1), [report(1), report(2)], true)).toBe(1);
  });
});

describe('reportView', () => {
  const ready = { reports: [report(1)], complete: true };

  it('shows the report from the saved list', () => {
    expect(reportView(report(1).id, ready, 'ready')).toEqual({ show: 'page', report: report(1) });
  });

  it('says "not found" for a made-up id, or once every page is loaded without it', () => {
    expect(reportView('../members', ready, 'ready')).toEqual({ show: 'not-found' });
    expect(reportView(report(9).id, ready, 'ready')).toEqual({ show: 'not-found' });
  });

  it('keeps loading while more pages may hold it, and passes on the list’s own state', () => {
    expect(reportView(report(9).id, { ...ready, complete: false }, 'ready')).toEqual({
      show: 'shimmer',
    });
    expect(reportView(report(1).id, { reports: undefined, complete: false }, 'problem')).toEqual({
      show: 'problem',
    });
  });
});
