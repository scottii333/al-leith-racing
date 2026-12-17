import { reportOutcome } from './report-outcome';

describe('reportOutcome', () => {
  it('closes with "Report sent", and with "Already reported" when the admin has it', () => {
    expect(reportOutcome('sent')).toEqual({ toast: 'reportSheet.sent' });
    expect(reportOutcome('already-reported')).toEqual({ toast: 'reportSheet.already' });
  });

  it('stays open and says why it was not sent', () => {
    expect(reportOutcome('not-found')).toEqual({ problem: 'reportSheet.notFound' });
    expect(reportOutcome('refused')).toEqual({ problem: 'reportSheet.refused' });
    expect(reportOutcome('signed-out')).toEqual({ problem: 'saveProblem.signedOut' });
    expect(reportOutcome('network')).toEqual({ problem: 'reportSheet.cantSend' });
    expect(reportOutcome('unavailable')).toEqual({ problem: 'reportSheet.cantSend' });
  });
});
