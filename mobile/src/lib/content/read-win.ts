import { text } from '@/lib/api/read';
import {
  countOf,
  dayOf,
  idOf,
  linkOf,
  pairOf,
  rowOf,
  slugOf,
  type Row,
} from '@/lib/content/read-fields';
import { GRADES, SURFACES, WIN_COUNTRIES, type ContentWin } from '@/lib/content/types';

function placeWords(row: Row) {
  const going = pairOf(row, 'going');
  const otherTrainer = pairOf(row, 'otherTrainer');
  return {
    goingEn: going?.en,
    goingAr: going?.ar,
    otherTrainerEn: otherTrainer?.en,
    otherTrainerAr: otherTrainer?.ar,
  };
}

function resultWords(row: Row) {
  const distance = pairOf(row, 'distance');
  const jockey = pairOf(row, 'jockey');
  const margin = pairOf(row, 'margin');
  return {
    distanceEn: distance?.en,
    distanceAr: distance?.ar,
    jockeyEn: jockey?.en,
    jockeyAr: jockey?.ar,
    marginEn: margin?.en,
    marginAr: margin?.ar,
  };
}

function photoParts(row: Row) {
  const report = pairOf(row, 'report');
  const alt = pairOf(row, 'photoAlt');
  const newsAlt = pairOf(row, 'newsPhotoAlt');
  return {
    reportEn: report?.en,
    reportAr: report?.ar,
    photoUrl: linkOf(row.photoUrl),
    photoAltEn: alt?.en,
    photoAltAr: alt?.ar,
    photoFocusX: countOf(row.photoFocusX, 0, 100),
    newsPhotoUrl: linkOf(row.newsPhotoUrl),
    newsPhotoAltEn: newsAlt?.en,
    newsPhotoAltAr: newsAlt?.ar,
  };
}

/** The betting odds, kept only when they fit the 20 letters our server allows. */
function oddsOf(value: unknown): string | undefined {
  const written = text(value);
  return written && written.length <= 20 ? written : undefined;
}

/** The words every win needs in both languages, or nothing when one is missing. */
function requiredWords(row: Row) {
  const raceName = pairOf(row, 'raceName');
  const racecourse = pairOf(row, 'racecourse');
  const category = pairOf(row, 'category');
  if (!raceName || !racecourse || !category) return undefined;
  return {
    raceNameEn: raceName.en,
    raceNameAr: raceName.ar,
    racecourseEn: racecourse.en,
    racecourseAr: racecourse.ar,
    categoryEn: category.en,
    categoryAr: category.ar,
  };
}

/**
 * One win, or nothing when a needed part is wrong (an unknown country, a bad date or address, a
 * word missing in one language), so one bad row never blanks the Wins page.
 */
export function readWin(value: unknown): ContentWin | undefined {
  const row = rowOf(value);
  const country = WIN_COUNTRIES.find((known) => known === row.country);
  const id = idOf(row.id);
  const slug = slugOf(row.slug);
  const raceDate = dayOf(row.raceDate);
  const horseId = idOf(row.horseId);
  const words = requiredWords(row);
  if (!country || !id || !slug || !raceDate || !horseId || !words) return undefined;
  return {
    id,
    slug,
    raceDate,
    country,
    grade: GRADES.find((known) => known === row.grade),
    surface: SURFACES.find((known) => known === row.surface),
    winningTime: text(row.winningTime),
    odds: oddsOf(row.odds),
    horseId,
    trainerIds: Array.isArray(row.trainerIds)
      ? row.trainerIds.map(idOf).filter((trainer) => trainer !== undefined)
      : [],
    fieldSize: countOf(row.fieldSize, 2, 40),
    prizeAed: countOf(row.prizeAed, 0, 2_000_000_000),
    ...words,
    ...placeWords(row),
    ...resultWords(row),
    ...photoParts(row),
  };
}
