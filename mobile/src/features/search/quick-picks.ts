import type { ImageContentPosition, ImageSource } from 'expo-image';

import type { PublicTrainer, PublicWin } from '@/features/public-content/public-views';
import type { VenueKey } from '@/lib/data/race-days';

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

/** The UAE racecourses with their own colour, found by the English name so Arabic finds them too. */
const UAE_COURSES: Record<string, VenueKey> = {
  Meydan: 'meydan',
  'Abu Dhabi': 'abudhabi',
  'Jebel Ali': 'jebelali',
  'Al Ain': 'alain',
  Sharjah: 'sharjah',
};

/** The colour of a racecourse from its English name, or nothing when it is not a UAE course. */
export function uaeCourse(englishName: string | undefined): VenueKey | undefined {
  return englishName === undefined ? undefined : UAE_COURSES[englishName];
}

/** Each section stops at six chips, so the first one fits above the keyboard. */
export const QUICK_PICK_LIMIT = 6;

/**
 * The chips shown before anything is typed: horses, trainers and places, from the public content
 * (wins newest first, as our server sends them). `englishVenue` gives a win's racecourse in English.
 */
export function getQuickPicks(
  newest: readonly PublicWin[],
  team: readonly PublicTrainer[],
  englishVenue: (win: PublicWin) => string | undefined,
): QuickPicks {
  return {
    horses: horsePicks(newest),
    trainers: trainerPicks(team),
    places: placePicks(newest, englishVenue),
  };
}

/** Horses with the most wins first; the same number of wins puts the newest win first. */
function horsePicks(newest: readonly PublicWin[]): QuickPick[] {
  return mostFirst(newest, (win) => win.horse).map(({ words, first }) => ({
    words,
    photo: first.thumb,
    focus: first.focus,
  }));
}

/** Trainers in the Team page's order. One without a portrait is left out, as a chip needs a face. */
function trainerPicks(team: readonly PublicTrainer[]): QuickPick[] {
  return team
    .filter((member) => member.thumb !== undefined)
    .slice(0, QUICK_PICK_LIMIT)
    .map((member) => ({ words: member.name, photo: member.thumb }));
}

/** Racecourses where the horses won, the most wins first, each once. */
function placePicks(
  newest: readonly PublicWin[],
  englishVenue: (win: PublicWin) => string | undefined,
): QuickPick[] {
  return mostFirst(newest, (win) => win.venue).map(({ words, first }) => {
    const course = uaeCourse(englishVenue(first));
    return course ? { words, course } : { words };
  });
}

/**
 * Groups wins by the words given, most wins first. The wins come newest first and the sort keeps
 * that order for a tie, so the newest win breaks it.
 */
function mostFirst(newest: readonly PublicWin[], wordsOf: (win: PublicWin) => string) {
  const groups = new Map<string, { words: string; first: PublicWin; count: number }>();
  for (const win of newest) {
    const words = wordsOf(win);
    const group = groups.get(words);
    if (group) group.count += 1;
    else groups.set(words, { words, first: win, count: 1 });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, QUICK_PICK_LIMIT);
}
