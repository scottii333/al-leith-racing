import type { HorseWin } from '@/lib/api/horse-wins';

import { spokenWin, winLines, type WinWords } from './win-lines';

const words: WinWords = {
  distance: (metres) => `${metres.toLocaleString('en-GB')}m`,
  level: (level) => level,
  surface: (surface) => (surface === 'turf' ? 'Turf' : surface === 'dirt' ? 'Dirt' : 'All-weather'),
  date: (iso) => (iso === '2026-12-18' ? '18 Dec 2026' : '4 Dec 2026'),
};

const win: HorseWin = {
  id: 'w1',
  horseId: 'h1',
  raceName: 'Test race upshcawf',
  racecourse: 'Meydan',
  country: 'AE',
  raceDate: '2026-12-18',
};

describe('winLines', () => {
  it('shows the race, then the place and day, as in the design', () => {
    expect(winLines(win, words)).toEqual({
      title: 'Test race upshcawf',
      place: 'Meydan · 18 Dec 2026',
      facts: undefined,
    });
  });

  it('lists distance, surface, level and time in that order', () => {
    const full = {
      ...win,
      metres: 1600,
      surface: 'turf',
      level: 'G2',
      winningTime: '1:36.20',
    } as const;
    expect(winLines(full, words).facts).toBe('1,600m · Turf · G2 · 1:36.20');
  });

  it('leaves out what was not entered', () => {
    const some = { ...win, raceDate: '2026-12-04', metres: 1200, surface: 'dirt' } as const;
    expect(winLines(some, words)).toMatchObject({
      place: 'Meydan · 4 Dec 2026',
      facts: '1,200m · Dirt',
    });
  });
});

describe('what a screen reader says for a row', () => {
  it('reads the race sentence, then the facts, and nothing extra when there are none', () => {
    const sentence = 'Test race at Meydan, 18 Dec 2026';
    expect(spokenWin(sentence, { title: 'T', place: 'P', facts: '1,600m · Turf' })).toBe(
      `${sentence}. 1,600m · Turf`,
    );
    expect(spokenWin(sentence, { title: 'T', place: 'P', facts: undefined })).toBe(sentence);
  });
});
