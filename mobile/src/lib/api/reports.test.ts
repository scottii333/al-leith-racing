import type { ApiAnswer } from '@/lib/api/client';

import {
  isReportReady,
  REPORT_DETAILS_MAX,
  reportBody,
  reportDetailsNeeded,
  type ReadyReport,
  sendReport,
} from './reports';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const UPDATE_ID = '01900000-0000-7000-8000-0000000000a1';
const spam: ReadyReport = { kind: 'update', id: UPDATE_ID, reason: 'spam' };
const answering = (answer: ApiAnswer) => jest.fn(() => Promise.resolve(answer));

describe('isReportReady', () => {
  it('waits for a reason', () => {
    expect(isReportReady({ kind: 'update', id: UPDATE_ID })).toBe(false);
    expect(isReportReady({ kind: 'update', id: UPDATE_ID, details: 'Wrong horse' })).toBe(false);
  });

  it('takes a reason without an explanation', () => {
    expect(isReportReady(spam)).toBe(true);
    expect(isReportReady({ ...spam, details: '   ' })).toBe(true);
  });

  it('needs an explanation for Something else, and spaces alone are not one', () => {
    const other = { ...spam, reason: 'other' } as const;
    expect(isReportReady(other)).toBe(false);
    expect(isReportReady({ ...other, details: '  \n ' })).toBe(false);
    expect(isReportReady({ ...other, details: 'Another horse' })).toBe(true);
  });

  it('allows 500 letters after trimming, and not 501', () => {
    const full = 'a'.repeat(REPORT_DETAILS_MAX);
    expect(isReportReady({ ...spam, details: `  ${full}  ` })).toBe(true);
    expect(isReportReady({ ...spam, details: `${full}a` })).toBe(false);
  });

  it('counts like our server, so an emoji is two', () => {
    const almost = 'a'.repeat(REPORT_DETAILS_MAX - 1);
    expect(isReportReady({ ...spam, details: `${almost}🐎` })).toBe(false);
  });
});

describe('reportDetailsNeeded', () => {
  it('is only for Something else', () => {
    expect(reportDetailsNeeded('other')).toBe(true);
    expect(reportDetailsNeeded('abuse')).toBe(false);
    expect(reportDetailsNeeded(undefined)).toBe(false);
  });
});

describe('reportBody', () => {
  it('leaves out an empty explanation, never sending null', () => {
    expect(reportBody({ ...spam, details: '  ' })).toEqual({
      kind: 'update',
      id: UPDATE_ID,
      reason: 'spam',
    });
    expect(reportBody(spam)).not.toHaveProperty('details');
  });

  it('sends the explanation trimmed', () => {
    const report: ReadyReport = {
      kind: 'member',
      id: UPDATE_ID,
      reason: 'other',
      details: ' Rude ',
    };
    expect(reportBody(report)).toEqual({
      kind: 'member',
      id: UPDATE_ID,
      reason: 'other',
      details: 'Rude',
    });
  });
});

describe('sendReport', () => {
  it('posts the report to our server', async () => {
    const call = answering({ ok: true, data: { id: 'r1' } });
    await expect(sendReport({ ...spam, kind: 'comment' }, call)).resolves.toBe('sent');
    expect(call).toHaveBeenCalledWith('/reports', {
      post: { kind: 'comment', id: UPDATE_ID, reason: 'spam' },
    });
  });

  it('sends nothing when the report is not ready', async () => {
    const call = answering({ ok: true, data: null });
    await expect(sendReport({ ...spam, reason: 'other' }, call)).resolves.toBe('refused');
    expect(call).not.toHaveBeenCalled();
  });

  it.each([
    ['conflict', 'already-reported'],
    ['not-found', 'not-found'],
    ['refused', 'refused'],
    ['signed-out', 'signed-out'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
  ] as const)('explains a %s answer as %s', async (problem, result) => {
    await expect(sendReport(spam, answering({ ok: false, problem }))).resolves.toBe(result);
  });
});
