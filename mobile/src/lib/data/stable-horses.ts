import type { ImageSource } from 'expo-image';

import type { TeamKey } from '@/lib/data/team';
import { photoCacheKey } from '@/lib/photo-url';
import { TEAM_HORSES } from '@/lib/data/team-horses';
import { getAllWins, gradeRank, type Win } from '@/lib/data/wins';

/** Where a horse was bred: the code written after its name in the owner's list, such as "(IRE)". */
export type BredIn = 'AE' | 'CHI' | 'FR' | 'GB' | 'IRE' | 'USA';
const BRED_IN: readonly string[] = ['AE', 'CHI', 'FR', 'GB', 'IRE', 'USA'];

/**
 * Details that only the system admin enters. None are entered yet (that needs our server),
 * so the screen says "Not added yet" instead of guessing.
 */
export type HorseDetails = {
  age?: number;
  sex?: string;
  breed?: string;
  sire?: string;
  dam?: string;
  colour?: string;
  /** The year the horse was born, when a trainer gives it. */
  foaled?: number;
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
  trainers: TeamKey[];
  details: HorseDetails;
  /** Newest first. */
  wins: Win[];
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

/** A link-safe key from a name: "N. Au Dessus" becomes "n-au-dessus". */
export function horseKey(name: string): string {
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

/**
 * Every horse in the owner's lists, once each. A horse shared by two trainers is listed under
 * both in the lists, so the trainers are joined here.
 */
export function buildStableHorses(
  lists: Readonly<Record<TeamKey, readonly string[]>>,
  wins: readonly Win[],
): StableHorse[] {
  const byKey = new Map<string, StableHorse>();
  for (const [trainer, listed] of Object.entries(lists) as [TeamKey, readonly string[]][]) {
    for (const entry of listed) addHorse(byKey, entry, trainer, wins);
  }
  return [...byKey.values()];
}

/** Adds one horse from a list, or adds the trainer to a horse already seen in another list. */
function addHorse(
  byKey: Map<string, StableHorse>,
  entry: string,
  trainer: TeamKey,
  wins: readonly Win[],
): void {
  const { name, bredIn } = splitName(entry);
  const key = horseKey(name);
  const known = byKey.get(key);
  if (!known) {
    const horseWins = wins.filter((win) => win.horse === name);
    byKey.set(key, { key, name, bredIn, trainers: [trainer], details: {}, wins: horseWins });
  } else if (!known.trainers.includes(trainer)) {
    known.trainers.push(trainer);
  }
}

// The stable's listed horses, for owners and the admin. A trainer's own come from our server (`src/lib/api/horses.ts`).
const allHorses: readonly StableHorse[] = buildStableHorses(TEAM_HORSES, getAllWins());

/** A horse's wins from the wins list, matched by name whatever the capitals or spacing. */
export function winsOfHorse(name: string, wins: readonly Win[] = getAllWins()): Win[] {
  const key = horseKey(name);
  return wins.filter((win) => horseKey(win.horse) === key);
}

/** Every horse of the stable. */
export function getStableHorses(): readonly StableHorse[] {
  return allHorses;
}

/** The horses one trainer has, by their Team page key or account id. */
export function stableHorsesOf(trainer: string, horses = allHorses): StableHorse[] {
  return horses.filter(
    (horse) =>
      horse.trainers.some((key) => key === trainer) ||
      horse.accounts?.some((account) => account.id === trainer),
  );
}

/**
 * One horse by its key, or nothing. The key comes from a link (untrusted), so only a key that is
 * really in the list finds a horse.
 */
export function getHorse(key: string | string[] | undefined): StableHorse | undefined {
  if (typeof key !== 'string') return undefined;
  return allHorses.find((horse) => horse.key === key);
}

/**
 * The photo to show: the one the horse's trainer set, else the newest win's photo, else nothing and
 * the screen shows the logo. The set photo is saved under its picture's name, not its signed link.
 */
export function horsePhoto(horse: StableHorse): ImageSource | undefined {
  if (horse.photoUrl) return { uri: horse.photoUrl, cacheKey: photoCacheKey(horse.photoUrl) };
  return horse.wins[0]?.photo;
}

export type HorseRecord = { wins: number; groupWins: number; best?: Win };

/** Wins, Group wins and the biggest win (the highest Group level, the newest if two match). */
export function horseRecord(horse: StableHorse): HorseRecord {
  let best: Win | undefined;
  for (const win of horse.wins) {
    if (!best || gradeRank(win) > gradeRank(best)) best = win;
  }
  return {
    wins: horse.wins.length,
    groupWins: horse.wins.filter((win) => win.grade).length,
    best: best && best.grade ? best : undefined,
  };
}
