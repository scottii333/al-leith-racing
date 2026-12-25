import type { ImageSource } from 'expo-image';

import type { Grade } from '@/lib/content/types';
import { photoCacheKey } from '@/lib/photo-url';

/** Where a horse was bred: the code written after its name in the owner's list, such as "(IRE)". */
export type BredIn = 'AE' | 'CHI' | 'FR' | 'GB' | 'IRE' | 'USA';
const BRED_IN: readonly string[] = ['AE', 'CHI', 'FR', 'GB', 'IRE', 'USA'];

/**
 * Details that only the system admin enters. None are entered yet (that needs our server),
 * so the screen says "Not added yet" instead of guessing.
 */
type HorseDetails = {
  age?: number;
  sex?: string;
  breed?: string;
  sire?: string;
  dam?: string;
  colour?: string;
  /** The year the horse was born, when a trainer gives it. */
  foaled?: number;
};

/** What a horse's Record needs to know about one of its wins. */
export type HorseWin = {
  /** The address of the race report. */
  key: string;
  /** `YYYY-MM-DD`. */
  isoDate: string;
  grade?: Grade;
  /** The race's name, in the app's language. */
  race: string;
  photo?: ImageSource;
};

/** One of the stable's horses, with the trainers who have it and its wins on record. */
export type StableHorse = {
  /** Our server's id, on a horse from our server. It grows with time (UUIDv7), so it also orders by newest. */
  id?: string;
  /** Used in links, for example /members/horse/miss-yechance. */
  key: string;
  /** The name without the country code, as race results write it. */
  name: string;
  bredIn?: BredIn;
  /** The addresses of the Team page trainers who have it (a listed horse). */
  trainers: string[];
  details: HorseDetails;
  /** Newest first. */
  wins: HorseWin[];
  /**
   * The trainers' accounts, on a horse from our server (decision 0063). A listed horse names Team
   * page trainers in `trainers` instead.
   */
  accounts?: { id: string; name: string; photoUrl?: string }[];
  /** A 1-hour link to the photo a trainer set, on a horse from our server. It comes before any win photo. */
  photoUrl?: string;
};

/** "Vercors (IRE)" becomes the name "Vercors" and the code "IRE". */
export function splitName(listed: string): { name: string; bredIn?: BredIn } {
  const match = /^(.*) \(([A-Z]+)\)$/.exec(listed);
  if (!match?.[1] || !match[2] || !BRED_IN.includes(match[2])) return { name: listed };
  return { name: match[1], bredIn: match[2] as BredIn };
}

/**
 * A name as our server compares names: "Au Dessus" becomes "au-dessus". Never for a link, as our
 * server makes those and a review account's horse has another one (decision 0125).
 */
export function nameKey(name: string): string {
  return (
    name
      // Accents come off first, so "Étoile" keeps its "e" (rule R9 allows accented names).
      .normalize('NFD')
      .replace(/\p{Mn}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  );
}

/** The horses one trainer has, by their Team page key or account id. */
export function stableHorsesOf(trainer: string, horses: readonly StableHorse[]): StableHorse[] {
  return horses.filter(
    (horse) =>
      horse.trainers.some((key) => key === trainer) ||
      horse.accounts?.some((account) => account.id === trainer),
  );
}

/**
 * The photo to show: the one the horse's trainer set, else that of the newest win that has one, else
 * nothing and the screen shows the logo. The set photo is saved under its name, not its signed link.
 */
export function horsePhoto(horse: StableHorse): ImageSource | undefined {
  if (horse.photoUrl) return { uri: horse.photoUrl, cacheKey: photoCacheKey(horse.photoUrl) };
  return horse.wins.find((win) => win.photo)?.photo;
}

export type HorseRecord = { wins: number; groupWins: number; best?: HorseWin };

const GRADE_RANK: Record<Grade, number> = { G1: 3, G2: 2, G3: 1 };

/** A higher number means a bigger race. A win in no Group race is 0. */
const gradeRank = (win: HorseWin) => (win.grade ? GRADE_RANK[win.grade] : 0);

/** Wins, Group wins and the biggest win (the highest Group level, the newest if two match). */
export function horseRecord(horse: StableHorse): HorseRecord {
  let best: HorseWin | undefined;
  for (const win of horse.wins) {
    if (!best || gradeRank(win) > gradeRank(best)) best = win;
  }
  return {
    wins: horse.wins.length,
    groupWins: horse.wins.filter((win) => win.grade).length,
    best: best && best.grade ? best : undefined,
  };
}
