import type { Translator } from '../../translation/translator.js';
import { arabicOf } from '../arabic-of.js';
import type { WinRow } from './content-wins.repository.js';
import type {
  ArabicWords,
  TranslatedWin,
  WinBody,
} from './content-wins.schemas.js';

type ArabicKey = keyof ArabicWords;

// English box, its Arabic box and the longest the Arabic may be (the database checks the same).
export const WIN_PAIRS = [
  { en: 'otherTrainerEn', ar: 'otherTrainerAr', max: 80 },
  { en: 'goingEn', ar: 'goingAr', max: 40 },
  { en: 'raceNameEn', ar: 'raceNameAr', max: 120 },
  { en: 'racecourseEn', ar: 'racecourseAr', max: 80 },
  { en: 'categoryEn', ar: 'categoryAr', max: 80 },
  { en: 'distanceEn', ar: 'distanceAr', max: 40 },
  { en: 'jockeyEn', ar: 'jockeyAr', max: 80 },
  { en: 'marginEn', ar: 'marginAr', max: 40 },
  { en: 'reportEn', ar: 'reportAr', max: 2000 },
  { en: 'photoAltEn', ar: 'photoAltAr', max: 300 },
  { en: 'newsPhotoAltEn', ar: 'newsPhotoAltAr', max: 300 },
] as const;

// Only English that is filled, and new or changed, is translated: an unchanged box keeps its Arabic and a cleared box loses it.
export async function translatedWin(
  translator: Translator,
  english: WinBody,
  current?: WinRow,
): Promise<TranslatedWin> {
  const kept: Partial<Record<ArabicKey, string>> = {};
  const toDo: Partial<Record<ArabicKey, { text: string; max: number }>> = {};
  for (const { en, ar, max } of WIN_PAIRS) {
    const text = english[en];
    if (text === null) continue;
    const stored = current?.[en] === text ? current[ar] : null;
    if (stored) kept[ar] = stored;
    else toDo[ar] = { text, max };
  }
  const made = await arabicOf(translator, toDo);
  const arabic = Object.fromEntries(
    WIN_PAIRS.map(({ ar }) => [ar, kept[ar] ?? made[ar] ?? null]),
  ) as unknown as ArabicWords;
  return { ...english, ...arabic };
}
