import type { HorseWin } from '@/lib/api/horse-wins';
import type { WinLevel, WinSurface } from '@/lib/data/horse-win-input';

/** The words a win's lines need, so this file stays free of the screen's language code. */
export type WinWords = {
  /** "1,600m" from a number of metres. */
  distance: (metres: number) => string;
  /** "G2" or "Handicap". */
  level: (level: WinLevel) => string;
  surface: (surface: WinSurface) => string;
  /** "18 Dec 2026" from "2026-12-18". */
  date: (iso: string) => string;
};

/** What a row of the Record shows: the race, where and when, and the facts that were entered. */
export type WinLines = { title: string; place: string; facts: string | undefined };

/** The facts in the order of the design: distance, surface, level, time; nothing when none was entered. */
export function winLines(win: HorseWin, words: WinWords): WinLines {
  const facts = [
    win.metres === undefined ? undefined : words.distance(win.metres),
    win.surface ? words.surface(win.surface) : undefined,
    win.level ? words.level(win.level) : undefined,
    win.winningTime,
  ].filter((fact) => fact !== undefined);
  return {
    title: win.raceName,
    place: `${win.racecourse} · ${words.date(win.raceDate)}`,
    facts: facts.length > 0 ? facts.join(' · ') : undefined,
  };
}

/** What a screen reader says for the whole row: the race sentence, then the facts that were entered. */
export function spokenWin(sentence: string, lines: WinLines): string {
  return lines.facts ? `${sentence}. ${lines.facts}` : sentence;
}
