import type { StaticImageData } from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";

import { rtlLocales, type Locale } from "@/i18n/routing";

import {
  ACHIEVEMENT_PHOTO_FOCUS,
  ACHIEVEMENT_PHOTOS,
} from "./achievement-photos";
import { ACHIEVEMENTS, type AchievementRecord } from "./achievements";
import { formatLongDate } from "./dates";
import { getRaceCalendar, type VenueKey } from "./race-calendar";
import { TEAM_KEYS, TEAM_PHOTOS, type TeamKey } from "./team";

/**
 * Everything the app page's phones show, already worded in the visitor's
 * language. The screens are drawn in the browser, so this is plain data:
 * words, and image addresses sized for a phone screen.
 */
export type PhoneScreens = {
  rtl: boolean;
  locale: string;
  labels: {
    updates: string;
    races: string;
    wins: string;
    searchUpdates: string;
    trainers: string;
    seeAll: string;
    seenBy: string;
    searchRaces: string;
    soonestFirst: string;
    latestWins: string;
  };
  trainers: { name: string; photo: string }[];
  update: {
    name: string;
    role: string;
    photo: string;
    caption: string;
    image: string;
    focusX: number;
  };
  races: { heading: string; venue: VenueKey; title: string; details: string }[];
  headline: {
    category: string;
    horse: string;
    race: string;
    place: string;
    image: string;
    focusX: number;
  };
  latest: { horse: string; place: string; image: string; focusX: number }[];
};

// Next.js resizes the photo to this width, so a phone screen never downloads the original.
const sized = (image: StaticImageData, width: 128 | 640) =>
  `/_next/image?url=${encodeURIComponent(image.src)}&w=${width}&q=75`;

const isPictured = (key: string): key is TeamKey =>
  (TEAM_KEYS as readonly string[]).includes(key) &&
  Boolean(TEAM_PHOTOS[key as TeamKey]);

/** "90% 50%" becomes 0.9, the share of the spare width cropped from the left. */
const focusOf = (win: AchievementRecord) =>
  Number.parseFloat(ACHIEVEMENT_PHOTO_FOCUS[win.photo] ?? "50") / 100;

export async function getPhoneScreens(locale: string): Promise<PhoneScreens> {
  const t = await getTranslations({ locale, namespace: "membersApp.screens" });
  const tTeam = await getTranslations({ locale, namespace: "team.members" });
  const tWins = await getTranslations({
    locale,
    namespace: "achievements.items",
  });
  const format = await getFormatter({ locale });
  const calendar = await getRaceCalendar(locale);

  const newestFirst = [...ACHIEVEMENTS].sort((a, b) =>
    b.isoDate.localeCompare(a.isoDate),
  );
  const place = (win: AchievementRecord) =>
    `${tWins(`${win.key}.venue`)} · ${formatLongDate(format, win.isoDate)}`;
  const winPhoto = (win: AchievementRecord) => ({
    image: sized(ACHIEVEMENT_PHOTOS[win.photo], 640),
    focusX: focusOf(win),
  });

  // The update shows the newest win whose trainer is on the team with a portrait.
  const updateWin =
    newestFirst.find((win) => win.trainers.some(isPictured)) ?? newestFirst[0];
  const updateTrainer = updateWin.trainers.find(isPictured) ?? TEAM_KEYS[0];
  const headlineWin =
    newestFirst.find((win) => win.grade === "G1") ?? newestFirst[0];

  return {
    rtl: rtlLocales.includes(locale as Locale),
    locale,
    labels: {
      updates: t("updates"),
      races: t("races"),
      wins: t("wins"),
      searchUpdates: t("searchUpdates"),
      trainers: t("trainers"),
      seeAll: t("seeAll"),
      seenBy: t("seenBy"),
      searchRaces: t("searchRaces"),
      soonestFirst: t("soonestFirst"),
      latestWins: t("latestWins"),
    },
    trainers: TEAM_KEYS.filter(isPictured)
      .slice(0, 4)
      .map((key) => ({
        name: tTeam(`${key}.name`),
        photo: sized(TEAM_PHOTOS[key] as StaticImageData, 128),
      })),
    update: {
      name: tTeam(`${updateTrainer}.name`),
      role: tTeam(`${updateTrainer}.role`),
      photo: TEAM_PHOTOS[updateTrainer]
        ? sized(TEAM_PHOTOS[updateTrainer], 128)
        : "",
      caption: `${updateWin.horse} · ${tWins(`${updateWin.key}.venue`)}`,
      ...winPhoto(updateWin),
    },
    races: calendar.entries.slice(0, 3).map((entry) => {
      const race =
        entry.races.find((candidate) => candidate.feature) ?? entry.races[0];
      return {
        heading: `${entry.longDate} · ${calendar.venues[entry.venue]}`,
        venue: entry.venue,
        title: race.title,
        details: race.details,
      };
    }),
    headline: {
      category: tWins(`${headlineWin.key}.category`),
      horse: headlineWin.horse,
      race: tWins(`${headlineWin.key}.race`),
      place: place(headlineWin),
      ...winPhoto(headlineWin),
    },
    latest: newestFirst
      .filter((win) => win.key !== headlineWin.key)
      .slice(0, 2)
      .map((win) => ({
        horse: win.horse,
        place: place(win),
        ...winPhoto(win),
      })),
  };
}
