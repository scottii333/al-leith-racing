import { translateIfPresent } from '@/i18n';
import { getAllWins, getWin } from '@/lib/data/wins';

import { reportFacts } from './report-facts';

const valueOf = (key: string, label: string) => {
  const win = getWin(key);
  return (win ? reportFacts(win, 'en') : []).find((fact) => fact.label === label)?.value;
};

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
      'Jockey',
      'Distance',
      'Time',
      'Margin',
      'Odds',
    ]);
    expect(facts.find((fact) => fact.trainerKey)).toMatchObject({
      value: 'Karl Burke',
      trainerKey: 'burke',
    });
  });

  it('leaves out a level that a win does not have', () => {
    const win = getWin('thunder');
    const labels = (win ? reportFacts(win, 'en') : []).map((fact) => fact.label);
    expect(labels).not.toContain('Level');
  });

  it('shows a trainer who is not on the team as a plain name, with no sheet to open', () => {
    const win = getWin('thunder');
    const trainer = (win ? reportFacts(win, 'en') : []).find((fact) => fact.label === 'Trainer');
    expect(trainer).toEqual({ label: 'Trainer', value: 'Musabbeh Al Mheiri' });
  });

  it('leaves out the trainer when a win names none, on the team or in its facts', () => {
    const rakaan = getWin('rakaan');
    const win = rakaan && { ...rakaan, trainers: [] };
    const labels = (win ? reportFacts(win, 'en') : []).map((fact) => fact.label);
    expect(labels).not.toContain('Trainer');
  });

  it('names a trainer in the facts only when the trainer is not on the team', () => {
    for (const win of getAllWins().filter((one) => one.trainers.length > 0)) {
      for (const language of ['en', 'ar'] as const) {
        const name = translateIfPresent(language, `wins.${win.key}.facts.trainer`);
        expect([win.key, language, name]).toEqual([win.key, language, undefined]);
      }
    }
  });

  it('gives every win a trainer and a jockey, in both languages', () => {
    for (const language of ['en', 'ar'] as const) {
      const wanted = ['trainer', 'jockey'].map((key) =>
        translateIfPresent(language, `report.labels.${key}`),
      );
      for (const win of getAllWins()) {
        const labels = reportFacts(win, language).map((fact) => fact.label);
        // The win's key in the result names the one that misses a fact.
        expect([win.key, wanted.every((label) => label && labels.includes(label))]).toEqual([
          win.key,
          true,
        ]);
      }
    }
  });

  it('holds the facts that used to be only in the short note', () => {
    expect(valueOf('ezz', 'Surface')).toBe('All-weather (standard)');
    expect(valueOf('karama', 'Surface')).toBe('All-weather (standard)');
    expect(valueOf('spareo', 'Surface')).toBe('Good-soft turf');
    expect(valueOf('yechance', 'Odds')).toBe('8/1');
    expect(valueOf('buraak', 'Trainer')).toBe('Ali Mohamed');
    expect(valueOf('buraak', 'Surface')).toBe('Sand');
    expect(valueOf('yechanceCatterick', 'Trainer')).toBe('Jack Morland');
    expect(valueOf('rakaan', 'Field')).toBe('8 runners');
    expect(valueOf('laithStrasbourg', 'Surface')).toBe('Good-soft ground');
  });

  it('writes the facts in Arabic for Arabic', () => {
    const win = getWin('spareo');
    expect(win && reportFacts(win, 'ar')[2]?.value).toBe('فرنسا');
  });
});

describe('short notes', () => {
  it('are left out where the facts already say everything', () => {
    for (const key of ['alLaithAlAin', 'alLaith', 'rakaan']) {
      expect(translateIfPresent('en', `wins.${key}.detail`)).toBeUndefined();
      expect(translateIfPresent('ar', `wins.${key}.detail`)).toBeUndefined();
    }
  });
});
