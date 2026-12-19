/**
 * Makes the bundled copy of the public content (src/lib/content/snapshot.json) and the list of
 * bundled photos (seed-photos.ts) and the old keys of wins and trainers (legacy-keys.ts) from the facts and words the app holds today, in the shape of
 * `GET /content` (backend/docs/content-api.md). Run from mobile/ with `npm run content:snapshot`;
 * `--check` only says whether the files are current. Docs: docs/data-flow.md, "Public content".
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import prettier from 'prettier';
import ts from 'typescript';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const OUT_JSON = path.join(SRC, 'lib/content/snapshot.json');
const OUT_PHOTOS = path.join(SRC, 'lib/content/seed-photos.ts');
const OUT_KEYS = path.join(SRC, 'lib/content/legacy-keys.ts');
const AS_OF = '2026-12-12';

const modules = new Map();

/** Runs one of the app's TypeScript data files as it is, with every picture standing in as its path. */
function load(file) {
  if (modules.has(file)) return modules.get(file).exports;
  const code = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  modules.set(file, module);
  const dir = path.dirname(file);
  const needs = (id) => {
    const target = id.startsWith('@/') ? path.join(SRC, id.slice(2)) : path.resolve(dir, id);
    return /\.(jpg|png)$/.test(target) ? { asset: target } : load(`${target}.ts`);
  };
  new Function('require', 'module', 'exports', code)(needs, module, module.exports);
  return module.exports;
}

const data = (name) => load(path.join(SRC, 'lib/data', `${name}.ts`));
const words = (language) =>
  JSON.parse(readFileSync(path.join(SRC, `messages/${language}.json`), 'utf8'));

const slugify = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 80)
    .replace(/^-|-$/g, '');

/** An id that looks like the ones our server makes and is the same on every run. */
function idFor(kind, slug) {
  const hash = createHash('sha256').update(`${kind}:${slug}`).digest('hex');
  const variant = '89ab'[parseInt(hash[16], 16) % 4];
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-7${hash.slice(13, 16)}-${variant}${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

/** A slug that is not taken yet: `-2`, `-3` and so on is added on a clash, as our server does. */
function uniqueSlug(taken, wanted) {
  let slug = wanted;
  for (let number = 2; taken.has(slug); number += 1) slug = `${wanted}-${number}`;
  taken.add(slug);
  return slug;
}

const pair = (name, en, ar) => ({ [`${name}En`]: en ?? null, [`${name}Ar`]: ar ?? null });

function buildHorses(teamHorses, wins) {
  const { splitName, horseKey } = data('stable-horses');
  const taken = new Set();
  const byKey = new Map();
  const listed = [...Object.values(teamHorses).flat(), ...wins.map((win) => win.horse)];
  for (const entry of listed) {
    const { name, bredIn } = splitName(entry);
    const key = horseKey(name);
    if (!byKey.has(key)) byKey.set(key, { name, bredIn });
  }
  const horses = [...byKey.values()]
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
    .map(({ name, bredIn }) => {
      const slug = uniqueSlug(taken, slugify(name));
      return { id: idFor('horse', slug), slug, name, bredIn: bredIn ?? null };
    });
  return { horses, horseOf: (name) => horses.find((horse) => horse.name === splitName(name).name) };
}

function buildTrainers(team, countries, teamHorses, horseOf, en, ar) {
  const taken = new Set();
  const seeds = {};
  const trainers = countries.flatMap((country) =>
    team
      .filter((member) => member.country === country)
      .map((member, index) => {
        const words_en = en.team.members[member.key];
        const words_ar = ar.team.members[member.key];
        const slug = uniqueSlug(taken, slugify(words_en.name));
        if (member.photo) seeds[slug] = { photo: member.photo.asset, thumb: member.thumb?.asset };
        return {
          id: idFor('trainer', slug),
          slug,
          key: member.key,
          fullName: words_en.name,
          fullNameAr: words_ar.name,
          country,
          knownFor: member.knownFor ?? null,
          ...pair('bio', words_en.bio, words_ar.bio),
          photoUrl: null,
          ...pair('photoAlt', words_en.alt, words_ar.alt),
          position: index + 1,
          horseIds: teamHorses[member.key].map((entry) => horseOf(entry).id),
        };
      }),
  );
  return { trainers, seeds };
}

/** How the app's one "surface" word splits into the contract's surface and going. */
const SURFACES = {
  Dirt: { surface: 'dirt' },
  Turf: { surface: 'turf' },
  'All-weather': { surface: 'all_weather' },
  'All-weather (standard)': { surface: 'all_weather', going: 'standard', arGoing: /\((.*)\)/ },
  'Good-soft turf': { surface: 'turf', going: 'good-soft', arGoing: /^عشب (.*)$/ },
  'Good-soft ground': { going: 'Good-soft ground' },
  Sand: { going: 'Sand' },
};

function surfaceOf(factEn, factAr) {
  if (!factEn) return { surface: null, ...pair('going') };
  const known = SURFACES[factEn];
  if (!known) throw new Error(`The surface "${factEn}" has no place in the contract yet.`);
  const goingAr = known.arGoing ? factAr.match(known.arGoing)?.[1] : known.going && factAr;
  return { surface: known.surface ?? null, ...pair('going', known.going, goingAr) };
}

const need = (text, pattern, what) => {
  const found = pattern.exec(text);
  if (!found) throw new Error(`Cannot read ${what} from "${text}".`);
  return Number(found[1].replaceAll(',', ''));
};

function buildWin(win, index, { en, ar, horseOf, trainers, taken }) {
  const w = en.wins[win.key];
  const wa = ar.wins[win.key];
  const horse = horseOf(win.horse);
  const year = win.isoDate.slice(0, 4);
  const slug = uniqueSlug(taken, slugify(`${horse.name} ${w.race} ${year}`));
  const focus = win.focus?.left ? Number.parseInt(win.focus.left, 10) : null;
  const trainerIds = win.trainers.map((key) => trainers.find((t) => t.key === key).id);
  return {
    id: idFor('win', slug),
    slug,
    raceDate: win.isoDate,
    country: win.country,
    grade: win.grade ?? null,
    ...surfaceOf(w.facts.surface, wa.facts.surface),
    winningTime: w.facts.time?.replace(/ seconds$/, '') ?? null,
    odds: w.facts.odds ?? null,
    horseId: horse.id,
    trainerIds,
    ...pair('otherTrainer', w.facts.trainer, wa.facts.trainer),
    ...pair('raceName', w.race, wa.race),
    ...pair('racecourse', w.venue, wa.venue),
    ...pair('category', w.category, wa.category),
    ...pair('distance', w.facts.distance, wa.facts.distance),
    ...pair('jockey', w.facts.jockey, wa.facts.jockey),
    ...pair('margin', w.facts.margin, wa.facts.margin),
    fieldSize: w.facts.field ? need(w.facts.field, /^(\d+) runners$/, 'the field') : null,
    prizeAed: w.facts.prize
      ? need(w.facts.prize, /^AED ([\d,]+) to the winner$/, 'the prize')
      : null,
    ...pair('report', w.detail, wa.detail),
    photoUrl: null,
    ...pair('photoAlt', w.alt, wa.alt),
    photoFocusX: focus,
    newsPhotoUrl: null,
    ...pair('newsPhotoAlt', win.newsPhoto ? w.newsAlt : null, win.newsPhoto ? wa.newsAlt : null),
    order: index,
  };
}

function buildContent() {
  const en = words('en');
  const ar = words('ar');
  const { getTeam, TEAM_COUNTRIES } = data('team');
  const { TEAM_HORSES } = data('team-horses');
  const { getAllWins } = data('wins');
  const { STABLE_STATS, OWNER_RESULTS } = data('stable-stats');
  const wins = getAllWins();
  const { horses, horseOf } = buildHorses(TEAM_HORSES, wins);
  const { trainers, seeds: trainerSeeds } = buildTrainers(
    getTeam(),
    TEAM_COUNTRIES,
    TEAM_HORSES,
    horseOf,
    en,
    ar,
  );
  const taken = new Set();
  const context = { en, ar, horseOf, trainers, taken };
  const built = wins.map((win, index) => buildWin(win, index, context));
  const winSeeds = Object.fromEntries(
    wins.map((win, index) => [
      built[index].slug,
      { photo: win.photo.asset, thumb: win.thumb?.asset, newsPhoto: win.newsPhoto?.asset },
    ]),
  );
  const content = {
    asOf: `${AS_OF}T00:00:00.000Z`,
    trainers: trainers.map(({ key: _key, ...trainer }) => trainer),
    horses,
    wins: built.map(({ order: _order, ...win }) => win),
    stableFacts: {
      horsesTotal: STABLE_STATS.horses,
      stables: STABLE_STATS.stables,
      countries: STABLE_STATS.countries,
      winsTotal: STABLE_STATS.wins,
      uae: {
        wins: OWNER_RESULTS.uae.wins,
        runs: OWNER_RESULTS.uae.runs,
        placings: OWNER_RESULTS.uae.placings,
        prizeAed: OWNER_RESULTS.uae.prizeMoneyAed,
      },
      europe: { ...OWNER_RESULTS.europe },
      asOf: AS_OF,
    },
  };
  const legacy = {
    wins: Object.fromEntries(wins.map((win, index) => [win.key, built[index].slug])),
    trainers: Object.fromEntries(trainers.map((trainer) => [trainer.key, trainer.slug])),
  };
  return { content, trainerSeeds, winSeeds, legacy };
}

const requireLine = (file) =>
  file
    ? `require('${path.relative(path.join(SRC, 'lib/content'), file).split(path.sep).join('/')}')`
    : undefined;

function seedLiteral(name, seeds) {
  const rows = Object.entries(seeds).map(([slug, seed]) => {
    const parts = Object.entries(seed)
      .filter(([, file]) => file)
      .map(([key, file]) => `${key}: ${requireLine(file)}`);
    return `  '${slug}': { ${parts.join(', ')} },`;
  });
  return `export const ${name}: Readonly<Record<string, SeedPhotos>> = {\n${rows.join('\n')}\n};\n`;
}

function photosSource({ trainerSeeds, winSeeds }) {
  return `import type { ImageSource } from 'expo-image';

// Made by scripts/content-snapshot.mjs from the pictures in src/assets: do not edit by hand.
// Image paths must be written out: \`@/\` does not work in \`require\`.
export type SeedPhotos = { photo: ImageSource; thumb?: ImageSource; newsPhoto?: ImageSource };

${seedLiteral('SEED_TRAINER_PHOTOS', trainerSeeds)}
${seedLiteral('SEED_WIN_PHOTOS', winSeeds)}`;
}

function keysSource({ legacy }) {
  const table = (name, keys) =>
    `export const ${name}: Readonly<Record<string, string>> = ${JSON.stringify(keys)};\n`;
  return `// Made by scripts/content-snapshot.mjs: do not edit by hand.
// The keys screens used before the public content came from our server, and the address each one has now.

${table('LEGACY_WIN_SLUGS', legacy.wins)}
${table('LEGACY_TRAINER_SLUGS', legacy.trainers)}`;
}

async function pretty(source, file) {
  const config = (await prettier.resolveConfig(file)) ?? {};
  return prettier.format(source, { ...config, filepath: file });
}

const made = buildContent();
const files = [
  [OUT_JSON, await pretty(JSON.stringify(made.content), OUT_JSON)],
  [OUT_PHOTOS, await pretty(photosSource(made), OUT_PHOTOS)],
  [OUT_KEYS, await pretty(keysSource(made), OUT_KEYS)],
];

if (process.argv.includes('--check')) {
  const stale = files.filter(([file, source]) => readFileSync(file, 'utf8') !== source);
  if (stale.length > 0) {
    console.error(
      `Out of date: ${stale.map(([file]) => path.relative(ROOT, file)).join(', ')}. Run npm run content:snapshot.`,
    );
    process.exit(1);
  }
  console.log('The content snapshot is current.');
} else {
  for (const [file, source] of files) writeFileSync(file, source);
  console.log(`Wrote ${files.map(([file]) => path.relative(ROOT, file)).join(', ')}.`);
}
