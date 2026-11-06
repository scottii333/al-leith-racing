import type { TeamKey } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';

/**
 * The horses each trainer has, from the owner's own lists (the same lists as the website's
 * client/src/lib/horses.ts). A horse shared by two trainers is listed under both. Horse names
 * are proper nouns, so they are not translated; the country code after a name is where the horse
 * was bred, as the owner's list writes it. "Highh Country" is spelt as the owner's list spells it.
 */
export const TEAM_HORSES: Record<TeamKey, readonly string[]> = {
  burke: ['Ezz Al Leith', 'Shoumokh Al Leith', 'Zaeer Al Leith', 'Miss Yechance'],
  cintra: [
    'Lamar (USA)',
    'Rakaan (USA)',
    'Vercors (IRE)',
    'Kanaille de Faust (FR)',
    'Roi de France (IRE)',
    'Jouncy (GB)',
    'Shoula Al Leith (GB)',
    'Foraat Al Leith (IRE)',
    'Haasim (IRE)',
    'Al Aseel (USA)',
    'Lattam Al Leith (USA)',
    'Amirat Al Leith (USA)',
    'Al Leith Shadow (USA)',
    'Majd Al Leith (USA)',
    'Al Leith Warrior (USA)',
  ],
  olascoaga: [
    'Lamar (USA)',
    'Rakaan (USA)',
    'Vercors (IRE)',
    'Kanaille de Faust (FR)',
    'Roi de France (IRE)',
    'Jouncy (GB)',
    'Shoula Al Leith (GB)',
    'Foraat Al Leith (IRE)',
    'Haasim (IRE)',
    'Al Aseel (USA)',
    'Lattam Al Leith (USA)',
    'Amirat Al Leith (USA)',
    'Al Leith Shadow (USA)',
    'Majd Al Leith (USA)',
    'Al Leith Warrior (USA)',
  ],
  watson: [
    'RB Blynd Date (USA)',
    'Leno (FR)',
    'Ranna (USA)',
    'Al Leith Tornado (USA)',
    'Al Leith Storm (USA)',
    'Al Leith Wonder (USA)',
    'Al Leith Spirit (USA)',
    'Al Leith Glory (USA)',
    'Capitan Danny (CHI)',
    'Highh Country',
  ],
  harmash: ['Alpine Trail (FR)', 'Pacifica Pier (IRE)', 'Antrim'],
  hadhrami: ['Al Mohandis (FR)'],
  mehairbi: ['Al Laith (AE)'],
  alaoui: ['Mossoul', 'Mahdi du Breuil'],
  watrigant: ['Qashmir Pol', 'Sabbat Moon Pol'],
  monfort: ['Renad (GB)', 'Saif Al Leith'],
  reynier: ['Al Rateel (USA)', 'Karama Al Leith (USA)', 'Laith'],
  fourcy: ['Gazelle Pol', 'Glossy Gwen Pol', 'Shareef Pol', 'Gelios'],
  demeaulte: ['Nabucco Al Maury', "Ska de l'Aigle", 'Spareo'],
  bietolini: ['Ghood', 'N. Au Dessus', 'N. Bambagia'],
};

export type TrainerHorse = {
  /** As the owner's list writes it, with the country it was bred in, for example "Vercors (IRE)". */
  name: string;
  /** True when this horse has won a Group 1 for the stable, so the screen can mark it. */
  groupOneWinner: boolean;
};

/** A trainer's horses, with the Group 1 winners marked. */
export function horsesOf(key: TeamKey): TrainerHorse[] {
  const groupOne = new Set(
    getAllWins()
      .filter((win) => win.grade === 'G1')
      .map((win) => win.horse),
  );
  // "Vercors (IRE)" and "Vercors" are the same horse: drop the country code to compare.
  return TEAM_HORSES[key].map((name) => ({
    name,
    groupOneWinner: groupOne.has(name.replace(/ \([A-Z]+\)$/, '')),
  }));
}
