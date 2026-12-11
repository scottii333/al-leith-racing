import type { ImageSource } from 'expo-image';
import { useSyncExternalStore } from 'react';

import type { TeamKey } from '@/lib/data/team';
import { TEAM_HORSES } from '@/lib/data/team-horses';
import { getAllWins, gradeRank, type Win } from '@/lib/data/wins';
import { clearOnSignOut } from '@/lib/session';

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
  /** Used in links, for example /members/horse/miss-yechance. */
  key: string;
  /** The name without the country code, as race results write it. */
  name: string;
  bredIn?: BredIn;
  trainers: TeamKey[];
  details: HorseDetails;
  /** Newest first. */
  wins: Win[];
  /** A photo the trainer chose when adding the horse. Otherwise the newest win's photo is used. */
  photo?: ImageSource;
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

const LISTED_HORSES = buildStableHorses(TEAM_HORSES, getAllWins());

// The owner's list, then the horses trainers add (decision 0033). Added horses are kept on this
// phone while the app is open, until our server stores them.
let allHorses: readonly StableHorse[] = LISTED_HORSES;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

clearOnSignOut(() => {
  allHorses = LISTED_HORSES;
  listeners.forEach((listener) => listener());
});

/** Adds a checked horse that a trainer entered. */
export function addStableHorse(horse: StableHorse) {
  allHorses = [...allHorses, horse];
  listeners.forEach((listener) => listener());
}

/** Every horse of the stable. */
export function getStableHorses(): readonly StableHorse[] {
  return allHorses;
}

/** Every horse of the stable, updated on screen when a trainer adds one. */
export function useStableHorses(): readonly StableHorse[] {
  return useSyncExternalStore(subscribe, getStableHorses);
}

/** The horses one trainer has: the owner's list first, then the ones they added. */
export function stableHorsesOf(trainer: TeamKey, horses = allHorses): StableHorse[] {
  return horses.filter((horse) => horse.trainers.includes(trainer));
}

/**
 * One horse by its key, or nothing. The key comes from a link (untrusted), so only a key that is
 * really in the list finds a horse.
 */
export function getHorse(key: string | string[] | undefined): StableHorse | undefined {
  if (typeof key !== 'string') return undefined;
  return allHorses.find((horse) => horse.key === key);
}

/** The trainer's photo, else the newest win's photo, or nothing: then the screen shows the logo. */
export function horsePhoto(horse: StableHorse): ImageSource | undefined {
  return horse.photo ?? horse.wins[0]?.photo;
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
