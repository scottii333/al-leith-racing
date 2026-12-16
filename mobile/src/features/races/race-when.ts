import type { Language, MessageKey } from '@/i18n';

import { pluralForm } from './race-text';

const DAY = 24 * 60 * 60 * 1000;
const UAE_OFFSET = 4 * 60 * 60 * 1000;

/** Today in the UAE, where race days are kept. The UAE has no summer time, so it is always four hours ahead of UTC. */
export function uaeToday(now: number = Date.now()): string {
  return new Date(now + UAE_OFFSET).toISOString().slice(0, 10);
}

/** Whole days from `today` to the race day, both "2026-12-23"; below zero once the race has passed. */
export function daysUntil(raceDate: string, today: string): number {
  return Math.round((Date.parse(`${raceDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY);
}

type Say = (key: MessageKey, values?: Record<string, string>) => string;

/** "Today", "Tomorrow" or "In 7 days" for the race ticket; nothing once the race has passed. */
export function raceCountdown(days: number, say: Say, language: Language): string | undefined {
  if (days < 0) return undefined;
  if (days === 0) return say('race.today');
  if (days === 1) return say('race.tomorrow');
  return say(`race.inDays.${pluralForm(days, language)}`, { count: String(days) });
}
