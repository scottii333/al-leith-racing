import { getWin } from '@/lib/data/wins';

import { reportFacts } from './report-facts';

describe('reportFacts', () => {
  it('lists the racecourse, date, country, level, trainer and the race facts we hold', () => {
    const win = getWin('yechance');
    const facts = win ? reportFacts(win, 'en') : [];
    expect(facts.map((fact) => fact.label)).toEqual([
      'Racecourse',
      'Date',
      'Country',
      'Level',
      'Trainer',
      'Distance',
      'Time',
      'Margin',
    ]);
    expect(facts.find((fact) => fact.trainerKey)).toMatchObject({
      value: 'Karl Burke',
      trainerKey: 'burke',
    });
  });

  it('leaves out a level and a trainer that a win does not have', () => {
    const win = getWin('thunder');
    const labels = (win ? reportFacts(win, 'en') : []).map((fact) => fact.label);
    expect(labels).not.toContain('Level');
    expect(labels).not.toContain('Trainer');
  });

  it('writes the facts in Arabic for Arabic', () => {
    const win = getWin('spareo');
    expect(win && reportFacts(win, 'ar')[2]?.value).toBe('فرنسا');
  });
});
