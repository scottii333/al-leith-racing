import type { Translator } from '../../translation/translator.js';
import { arabicOf } from '../arabic-of.js';
import type { TrainerRow } from './trainers-admin.repository.js';
import type {
  CreateTrainer,
  TranslatedTrainer,
} from './trainers-admin.schemas.js';

// English box, its Arabic box and the longest the Arabic may be (the database checks the same).
const PAIRS = [
  { en: 'fullName', ar: 'fullNameAr', max: 80 },
  { en: 'bioEn', ar: 'bioAr', max: 240 },
  { en: 'photoAltEn', ar: 'photoAltAr', max: 300 },
] as const;

// Only English that is new or changed is translated, so an edit that leaves a box alone keeps its Arabic and costs nothing.
export async function translatedTrainer(
  translator: Translator,
  english: Pick<CreateTrainer, 'fullName' | 'country'> & Partial<CreateTrainer>,
  current?: TrainerRow,
): Promise<TranslatedTrainer> {
  const kept: Partial<Record<(typeof PAIRS)[number]['ar'], string>> = {};
  const toDo: Partial<
    Record<(typeof PAIRS)[number]['ar'], { text: string; max: number }>
  > = {};
  for (const { en, ar, max } of PAIRS) {
    const text = english[en];
    if (text === undefined) continue;
    const stored = current?.[en] === text ? current[ar] : null;
    if (stored) kept[ar] = stored;
    else toDo[ar] = { text, max };
  }
  const made = await arabicOf(translator, toDo);
  return {
    ...english,
    fullNameAr: (kept.fullNameAr ?? made.fullNameAr)!,
    bioAr: kept.bioAr ?? made.bioAr,
    photoAltAr: kept.photoAltAr ?? made.photoAltAr,
  };
}
