import type { ImageContentPosition, ImageSource } from 'expo-image';

import type { VenueKey } from '@/lib/data/race-days';
import type { TeamMember } from '@/lib/data/team';
import { newestFirst, type Win } from '@/lib/data/wins';
import en from '@/messages/en.json';

/** One chip shown before typing: its words go into the search bar when tapped. */
export type QuickPick = {
  words: string;
  /** A small round photo: the horse's newest win or the trainer's portrait. Places show a pin. */
  photo?: ImageSource;
  focus?: ImageContentPosition;
  /** A UAE racecourse, so its pin takes that course's colour from the Races tab. */
  course?: VenueKey;
};

export type QuickPicks = {
  horses: QuickPick[];
  trainers: QuickPick[];
  places: QuickPick[];
};

/** The translated words a pick needs, given by the caller so this file stays free of the screen. */
export type QuickPickTexts = {
  venue: (win: Win) => string;
  trainerName: (member: TeamMember) => string;
};

/** Each section stops at six chips, so the first one fits above the keyboard. */
export const QUICK_PICK_LIMIT = 6;

/** The chips shown before anything is typed: horses, trainers and places, all from the app's own lists. */
export function getQuickPicks(
  wins: readonly Win[],
  team: readonly TeamMember[],
  texts: QuickPickTexts,
): QuickPicks {
  const newest = newestFirst(wins);
  return {
    horses: horsePicks(newest),
    trainers: trainerPicks(team, texts.trainerName),
    places: placePicks(newest, texts.venue),
  };
}

/** Horses with the most wins first; the same number of wins puts the newest win first. */
function horsePicks(newest: readonly Win[]): QuickPick[] {
  return mostFirst(newest, (win) => win.horse).map(({ words, first }) => ({
    words,
    photo: first.thumb,
    focus: first.focus,
  }));
}

/** Trainers in the Team page's order. One without a portrait is left out, as a chip needs a face. */
function trainerPicks(
  team: readonly TeamMember[],
  name: QuickPickTexts['trainerName'],
): QuickPick[] {
  return team
    .filter((member) => member.thumb !== undefined)
    .slice(0, QUICK_PICK_LIMIT)
    .map((member) => ({ words: name(member), photo: member.thumb }));
}

/** The UAE racecourses with their own colour, found by the English name so Arabic finds them too. */
const UAE_COURSES: Record<string, VenueKey> = {
  Meydan: 'meydan',
  'Abu Dhabi': 'abudhabi',
  'Jebel Ali': 'jebelali',
  'Al Ain': 'alain',
  Sharjah: 'sharjah',
};

/** Racecourses where the horses won, the most wins first, each once. */
function placePicks(newest: readonly Win[], venue: QuickPickTexts['venue']): QuickPick[] {
  return mostFirst(newest, venue).map(({ words, first }) => {
    const course = UAE_COURSES[en.wins[first.key].venue];
    return course ? { words, course } : { words };
  });
}

/**
 * Groups wins by the words given, most wins first. The wins come newest first and the sort keeps
 * that order for a tie, so the newest win breaks it.
 */
function mostFirst(newest: readonly Win[], wordsOf: (win: Win) => string) {
  const groups = new Map<string, { words: string; first: Win; count: number }>();
  for (const win of newest) {
    const words = wordsOf(win);
    const group = groups.get(words);
    if (group) group.count += 1;
    else groups.set(words, { words, first: win, count: 1 });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, QUICK_PICK_LIMIT);
}
