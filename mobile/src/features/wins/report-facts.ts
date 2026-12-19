import type { Language } from '@/i18n';
import { translate, translateIfPresent } from '@/i18n';
import type { PublicWin } from '@/features/public-content/public-views';
import type { WinFacts } from '@/features/public-content/win-words';
import { formatDate } from '@/lib/format-date';

export type ReportFact = {
  label: string;
  value: string;
  /** Set for the trainer: their name opens their details sheet. */
  trainerKey?: string;
};

// The race's own facts, in the order a racing reader expects. Only the ones a win has are shown.
const RACE_FACTS: readonly (keyof WinFacts)[] = [
  'jockey',
  'distance',
  'time',
  'margin',
  'odds',
  'surface',
  'field',
  'prize',
];

/** The trainer's box. A trainer not on the team has no sheet to open, so the name is plain text. */
function trainerFact(win: PublicWin, label: string): ReportFact | undefined {
  const [first] = win.trainers;
  if (!first) return win.otherTrainer ? { label, value: win.otherTrainer } : undefined;
  return {
    label,
    value: win.trainers.map((trainer) => trainer.name).join(', '),
    trainerKey: first.key,
  };
}

/** Every fact we hold for a win, ready to show. Nothing is guessed: a missing fact is left out. */
export function reportFacts(win: PublicWin, language: Language): ReportFact[] {
  const label = (key: string) => translateIfPresent(language, `report.labels.${key}`) ?? key;
  const facts: ReportFact[] = [
    { label: label('racecourse'), value: win.venue },
    { label: label('date'), value: formatDate(win.isoDate, language) },
    { label: label('country'), value: translate(language, `countries.${win.country}`) },
  ];
  if (win.grade) {
    facts.push({ label: label('level'), value: translate(language, `report.grades.${win.grade}`) });
  }
  const trainer = trainerFact(win, label('trainer'));
  if (trainer) facts.push(trainer);
  for (const key of RACE_FACTS) {
    const value = win.facts[key];
    if (value) facts.push({ label: label(key), value });
  }
  return facts;
}
