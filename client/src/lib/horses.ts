import type { RacingCountry } from "./countries";

/**
 * Al Leith Racing's horses, grouped by the trainer who has them. Saved from the
 * owner's own lists (UAE, and Europe — the France Galop trainer & horses list)
 * — nothing on the site reads this yet.
 *
 * `trainers` are keys of `team.members` in `messages/*.json` (a horse shared by
 * two trainers lists both). Horse names are proper nouns, so they are not
 * translated. `origin` is the country code written next to the horse in the
 * owner's list (blank when the list gave none); "US" in the UAE list is
 * stored as "USA" to match the rest.
 *
 * Names are kept as the owner's list spells them. "Al Laith" is correct (it is
 * how race results list that horse). "Highh Country" could not be found in
 * public records, so its spelling is unconfirmed.
 */
export type Horse = { name: string; origin?: string };

export type TrainerHorses = {
  /** Where this stable is based (Karl Burke's horses are in the UK; the rest of Europe is France; Buraak is in Morocco). */
  country: RacingCountry;
  trainers: readonly string[];
  horses: readonly Horse[];
};

export const HORSES_UAE: readonly TrainerHorses[] = [
  {
    country: "uae",
    trainers: ["cintra", "olascoaga"],
    horses: [
      { name: "Lamar", origin: "USA" },
      { name: "Rakaan", origin: "USA" },
      { name: "Vercors", origin: "IRE" },
      { name: "Kanaille de Faust", origin: "FR" },
      { name: "Roi de France", origin: "IRE" },
      { name: "Jouncy", origin: "GB" },
      { name: "Shoula Al Leith", origin: "GB" },
      { name: "Foraat Al Leith", origin: "IRE" },
      { name: "Haasim", origin: "IRE" },
      { name: "Al Aseel", origin: "USA" },
      { name: "Lattam Al Leith", origin: "USA" },
      { name: "Amirat Al Leith", origin: "USA" },
      { name: "Al Leith Shadow", origin: "USA" },
      { name: "Majd Al Leith", origin: "USA" },
      { name: "Al Leith Warrior", origin: "USA" },
    ],
  },
  {
    country: "uae",
    trainers: ["watson"],
    horses: [
      { name: "RB Blynd Date", origin: "USA" },
      { name: "Leno", origin: "FR" },
      { name: "Ranna", origin: "USA" },
      { name: "Al Leith Tornado", origin: "USA" },
      { name: "Al Leith Storm", origin: "USA" },
      { name: "Al Leith Wonder", origin: "USA" },
      { name: "Al Leith Spirit", origin: "USA" },
      { name: "Al Leith Glory", origin: "USA" },
      { name: "Capitan Danny", origin: "CHI" },
      { name: "Highh Country" },
    ],
  },
  {
    country: "uae",
    trainers: ["harmash"],
    horses: [
      { name: "Alpine Trail", origin: "FR" },
      { name: "Pacifica Pier", origin: "IRE" },
      { name: "Antrim" },
    ],
  },
  {
    country: "uae",
    trainers: ["mehairbi"],
    horses: [{ name: "Al Laith", origin: "AE" }],
  },
  {
    country: "uae",
    trainers: ["hadhrami"],
    horses: [{ name: "Al Mohandis", origin: "FR" }],
  },
];

export const HORSES_EUROPE: readonly TrainerHorses[] = [
  {
    country: "france",
    trainers: ["bernard"],
    horses: [{ name: "Mahdi du Breuil" }],
  },
  {
    country: "france",
    trainers: ["fourcy"],
    horses: [
      { name: "Gazelle Pol" },
      { name: "Glossy Gwen Pol" },
      { name: "Shareef Pol" },
    ],
  },
  {
    country: "france",
    trainers: ["monfort"],
    horses: [{ name: "Renad", origin: "GB" }, { name: "Saif Al Leith" }],
  },
  {
    country: "france",
    trainers: ["reynier"],
    horses: [
      { name: "Al Rateel", origin: "USA" },
      { name: "Karama Al Leith", origin: "USA" },
      { name: "Laith" },
    ],
  },
  {
    country: "france",
    trainers: ["demeaulte"],
    horses: [
      { name: "Nabucco Al Maury" },
      { name: "Ska de l'Aigle" },
      { name: "Spareo" },
    ],
  },
  {
    country: "france",
    trainers: ["watrigant"],
    horses: [{ name: "Qashmir Pol" }, { name: "Sabbat Moon Pol" }],
  },
  {
    country: "france",
    trainers: ["bietolini"],
    horses: [
      { name: "Ghood" },
      { name: "N. Au Dessus" },
      { name: "N. Bambagia" },
    ],
  },
  {
    country: "france",
    trainers: ["declerck"],
    horses: [
      { name: "Gelios" },
      { name: "Irada" },
      { name: "Samaya" },
      { name: "Shelly" },
    ],
  },
  {
    country: "uk",
    trainers: ["burke"],
    horses: [
      { name: "Ezz Al Leith" },
      { name: "Shoumokh Al Leith" },
      { name: "Zaeer Al Leith" },
      { name: "Miss Yechance" },
    ],
  },
];

/**
 * Morocco: not on the owner's October 2026 lists. Buraak raced in Al Leith
 * Racing's colours, trained by Ali Mohamed, when he won the UAE President Cup
 * at Casablanca-Anfa on 19 September 2026 (see the race reports in
 * `achievements.ts`).
 */
export const HORSES_MOROCCO: readonly TrainerHorses[] = [
  {
    country: "morocco",
    trainers: ["mohamed"],
    horses: [{ name: "Buraak" }],
  },
];
