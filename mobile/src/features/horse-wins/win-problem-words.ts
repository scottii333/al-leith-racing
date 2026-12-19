import type { MessageKey } from '@/i18n';
import type { WinProblem } from '@/lib/data/horse-win-input';

/** The words for each problem of a win's boxes; those the race form already says are shared. */
export const WIN_PROBLEM_WORDS: Record<WinProblem, MessageKey> = {
  raceName: 'trainerRaces.errors.race',
  racecourse: 'trainerRaces.errors.racecourse',
  country: 'horseWins.errors.country',
  date: 'trainerRaces.errors.date',
  future: 'horseWins.errors.future',
  jockey: 'horseWins.errors.jockey',
  metres: 'trainerRaces.errors.metres',
  time: 'horseWins.errors.time',
  margin: 'horseWins.errors.margin',
  odds: 'horseWins.errors.odds',
  field: 'horseWins.errors.field',
  prize: 'horseWins.errors.prize',
  report: 'horseWins.errors.report',
};
