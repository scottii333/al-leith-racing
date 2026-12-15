import type { Language } from '@/i18n';
import { translate, translateIfPresent } from '@/i18n';
import type { TeamKey } from '@/lib/data/team';
import type { Win } from '@/lib/data/wins';
import { formatDate } from '@/lib/format-date';

export type ReportFact = {
  label: string;
  value: string;
  /** Set for the trainer: their name opens their details sheet. */
  trainerKey?: TeamKey;
};

// The race's own facts, in the order a racing reader expects. Only the ones a win has are shown.
const RACE_FACTS = ['jockey', 'distance', 'time', 'margin', 'odds', 'surface', 'field', 'prize'];

/** The trainer's box. A trainer not on the team has no sheet to open, so the name is plain text. */
function trainerFact(win: Win, language: Language, label: string): ReportFact | undefined {
  if (win.trainers.length === 0) {
    const name = translateIfPresent(language, `wins.${win.key}.facts.trainer`);
    return name ? { label, value: name } : undefined;
  }
  const names = win.trainers.map((key) => translate(language, `team.members.${key}.name`));
  return { label, value: names.join(', '), trainerKey: win.trainers[0] };
}

/** Every fact we hold for a win, ready to show. Nothing is guessed: a missing fact is left out. */
export function reportFacts(win: Win, language: Language): ReportFact[] {
  const label = (key: string) => translateIfPresent(language, `report.labels.${key}`) ?? key;
  const facts: ReportFact[] = [
    { label: label('racecourse'), value: translate(language, `wins.${win.key}.venue`) },
    { label: label('date'), value: formatDate(win.isoDate, language) },
    { label: label('country'), value: translate(language, `countries.${win.country}`) },
  ];
  if (win.grade) {
    facts.push({ label: label('level'), value: translate(language, `report.grades.${win.grade}`) });
  }
  const trainer = trainerFact(win, language, label('trainer'));
  if (trainer) facts.push(trainer);
  for (const key of RACE_FACTS) {
    const value = translateIfPresent(language, `wins.${win.key}.facts.${key}`);
    if (value) facts.push({ label: label(key), value });
  }
  return facts;
}
