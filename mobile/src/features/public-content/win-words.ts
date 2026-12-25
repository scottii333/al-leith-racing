import { pluralForm } from '@/features/races/race-text';
import { type Language, translate } from '@/i18n';
import type { ContentWin } from '@/lib/content/types';
import { formatNumber } from '@/lib/format-number';

/** The race facts a report shows after the racecourse, date, country, level and trainer. */
export type WinFacts = {
  jockey?: string;
  distance?: string;
  time?: string;
  margin?: string;
  odds?: string;
  surface?: string;
  field?: string;
  prize?: string;
};

const FAVOURITE = /^(\S+) favourite$/;

/** "9/1" stays as it is; "11/10 favourite" gets the word of the language. */
function oddsWords(odds: string, language: Language): string {
  const favourite = FAVOURITE.exec(odds)?.[1];
  return favourite ? translate(language, 'report.favourite', { odds: favourite }) : odds;
}

/** "Turf", or "Turf (good-soft)" when the going is known; the going alone when the surface is not. */
function surfaceWords(win: ContentWin, language: Language): string | undefined {
  const going = language === 'ar' ? win.goingAr : win.goingEn;
  if (!win.surface) return going;
  const surface = translate(language, `report.surfaces.${win.surface}`);
  return going ? `${surface} (${going})` : surface;
}

/** A time of a minute or more is written as it is; a time in seconds only says so, as the owner's lists do. */
function timeWords(time: string, language: Language): string {
  return time.includes(':') ? time : translate(language, 'report.seconds', { time });
}

/** Arabic round thousands below a million are worded in ar.json, in digits: "ألف" would need plural forms. */
function prizeAmount(prize: number, language: Language): string {
  if (language === 'ar' && prize >= 1000 && prize < 1_000_000 && prize % 1000 === 0) {
    return translate(language, 'report.thousand', { count: String(prize / 1000) });
  }
  return formatNumber(prize, 'en');
}

/** Every fact a win has, in words of one language. A fact the win does not have is left out. */
export function winFacts(win: ContentWin, language: Language): WinFacts {
  const pick = (en?: string, ar?: string) => (language === 'ar' ? ar : en);
  return {
    jockey: pick(win.jockeyEn, win.jockeyAr),
    distance: pick(win.distanceEn, win.distanceAr),
    time: win.winningTime && timeWords(win.winningTime, language),
    margin: pick(win.marginEn, win.marginAr),
    odds: win.odds ? oddsWords(win.odds, language) : undefined,
    surface: surfaceWords(win, language),
    field:
      win.fieldSize === undefined
        ? undefined
        : translate(language, `report.field.${pluralForm(win.fieldSize, language)}`, {
            count: String(win.fieldSize),
          }),
    prize:
      win.prizeAed === undefined
        ? undefined
        : translate(language, 'report.prize', { amount: prizeAmount(win.prizeAed, language) }),
  };
}
