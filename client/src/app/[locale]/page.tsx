import type { StaticImageData } from "next/image";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";

import { About } from "@/components/home/About";
import { Achievements } from "@/components/home/Achievements";
import { RaceCalendar } from "@/components/home/RaceCalendar";
import type { RunKind, VenueKey } from "@/components/home/race-calendar-shared";
import { Sponsors } from "@/components/home/Sponsors";
import { Contact } from "@/components/home/Contact";
import { News, type NewsStory } from "@/components/home/News";
import { Team } from "@/components/home/Team";
import { Hero, type HeroSlideKey } from "@/components/home/Hero";
import { Marquee } from "@/components/home/Marquee";
import { ACHIEVEMENTS, type AchievementPhoto } from "@/lib/achievements";
import { HORSES_EUROPE, HORSES_UAE } from "@/lib/horses";
import type { CountryCode } from "@/components/home/Flags";
import champion from "../../../public/images/champ.jpg";
import racing from "../../../public/images/racing.jpg";
import trainer from "../../../public/images/trainer.jpg";
import cintra from "../../../public/images/antonio-cintra.jpg";
import bernardPortrait from "../../../public/member/mme-j-f-bernard.jpg";
import bietoliniPortrait from "../../../public/member/gianluca-bietolini.jpg";
import cintraPortrait from "../../../public/member/antonio-cintra.jpg";
import declerckPortrait from "../../../public/member/audrey-de-clerck.jpg";
import watrigantPortrait from "../../../public/member/damien-de-watrigant.jpg";
import demeaultePortrait from "../../../public/member/xavier-thomas-demeaulte.jpg";
import fourcyPortrait from "../../../public/member/thomas-fourcy.jpg";
import harmashPortrait from "../../../public/member/ahmad-bin-harmash.jpg";
import hadhramiPortrait from "../../../public/member/ibrahim-al-hadhrami.jpg";
import burkePortrait from "../../../public/member/karl-burke.jpg";
import monfortPortrait from "../../../public/member/francois-monfort.jpg";
import olascoagaPortrait from "../../../public/member/julio-olascoaga.jpg";
import reynierPortrait from "../../../public/member/jerome-reynier.jpg";
import watsonPortrait from "../../../public/member/doug-watson.jpg";

const NEWS_STORIES = [
  { key: "yechance", isoDate: "2026-10-04", image: champion },
  { key: "vercors", isoDate: "2026-03-06", image: racing },
  { key: "thunder", isoDate: "2026-03-15", image: trainer },
  { key: "cintra", isoDate: "2026-02-20", image: cintra },
] as const;

const TEAM_KEYS = [
  "burke",
  "cintra",
  "olascoaga",
  "watson",
  "harmash",
  "hadhrami",
  "mehairbi",
  "watrigant",
  "monfort",
  "reynier",
  "fourcy",
  "demeaulte",
  "bietolini",
  "bernard",
  "declerck",
] as const;
const TEAM_PHOTOS: Partial<Record<(typeof TEAM_KEYS)[number], StaticImageData>> = {
  burke: burkePortrait,
  cintra: cintraPortrait,
  olascoaga: olascoagaPortrait,
  watson: watsonPortrait,
  harmash: harmashPortrait,
  hadhrami: hadhramiPortrait,
  watrigant: watrigantPortrait,
  monfort: monfortPortrait,
  reynier: reynierPortrait,
  fourcy: fourcyPortrait,
  demeaulte: demeaultePortrait,
  bietolini: bietoliniPortrait,
  bernard: bernardPortrait,
  declerck: declerckPortrait,
};

// Sample fixtures, soonest first — replace with the real calendar.
const CALENDAR_ENTRIES = [
  { key: "trial1", iso: "2026-10-14T05:30:00Z", venue: "meydan", kind: "trial" },
  { key: "yechance", iso: "2026-10-24T14:35:00Z", venue: "alain", kind: "race" },
  { key: "trial2", iso: "2026-11-04T05:30:00Z", venue: "jebelali", kind: "trial" },
  { key: "vercors", iso: "2026-11-20T15:00:00Z", venue: "meydan", kind: "race" },
  { key: "thunder", iso: "2026-12-05T14:30:00Z", venue: "jebelali", kind: "race" },
  { key: "trial3", iso: "2026-12-17T05:30:00Z", venue: "abudhabi", kind: "trial" },
  { key: "mile", iso: "2027-01-16T15:10:00Z", venue: "abudhabi", kind: "race" },
  { key: "sprint", iso: "2027-01-28T14:45:00Z", venue: "sharjah", kind: "race" },
] as const satisfies readonly {
  key: string;
  iso: string;
  venue: VenueKey;
  kind: RunKind;
}[];

const SLIDE_KEYS: HeroSlideKey[] = ["racing", "trainer", "champion"];
const COUNTRY_CODES: CountryCode[] = ["uae", "uk", "france"];

// The About numbers are counted from the saved lists, not typed in.
const horseCount = [...HORSES_UAE, ...HORSES_EUROPE].reduce(
  (sum, stable) => sum + stable.horses.length,
  0,
);
const groupOneWins = ACHIEVEMENTS.filter((win) => win.grade === "G1").length;

// Stand-in photos for each win until real race photos arrive.
const ACHIEVEMENT_PHOTOS: Record<AchievementPhoto, StaticImageData> = {
  racing,
  stables: trainer,
  winnersCircle: champion,
};

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "hero" });
  const tMarquee = await getTranslations({ locale, namespace: "marquee" });
  const tSponsors = await getTranslations({ locale, namespace: "sponsors" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const tContact = await getTranslations({ locale, namespace: "contact" });
  const tNews = await getTranslations({ locale, namespace: "news" });
  const tCalendar = await getTranslations({ locale, namespace: "calendar" });
  const format = await getFormatter({ locale });
  const tTeam = await getTranslations({ locale, namespace: "team" });
  const tAbout = await getTranslations({ locale, namespace: "about" });
  const tAchievements = await getTranslations({
    locale,
    namespace: "achievements",
  });

  // "6 March 2026" in every locale's own words; "August 2026" when only the month is known.
  const longDate = (isoDate: string) =>
    (isoDate.length === 7
      ? (["month", "year"] as const)
      : (["day", "month", "year"] as const)
    )
      .map((part) =>
        format.dateTime(new Date(isoDate), {
          timeZone: "UTC",
          [part]: part === "month" ? "long" : "numeric",
        }),
      )
      .join(" ");

  const stories: NewsStory[] = NEWS_STORIES.map(({ key, isoDate, image }) => ({
    key,
    isoDate,
    image,
    date: longDate(isoDate),
    category: tNews(`stories.${key}.category`),
    title: tNews(`stories.${key}.title`),
    excerpt: key === "yechance" ? tNews(`stories.${key}.excerpt`) : "",
    alt: tNews(`stories.${key}.alt`),
  }));

  const countries = COUNTRY_CODES.map((code) => ({
    code,
    label: t(`countries.${code}`),
  }));

  const slides = SLIDE_KEYS.map((key, i) => {
    const label = t(`slides.${key}.label`);
    return {
      key,
      label,
      eyebrow: t(`slides.${key}.eyebrow`),
      title: t(`slides.${key}.title`),
      description: t(`slides.${key}.description`),
      alt: t(`slides.${key}.alt`),
      positionLabel: t("controls.slideLabel", {
        current: i + 1,
        total: SLIDE_KEYS.length,
      }),
      goToLabel: t("controls.goTo", { name: label }),
    };
  });

  // Only the big wins go on the homepage, newest first; the full list is for the Achievements page.
  const achievements = [...ACHIEVEMENTS.filter((win) => win.bigAchievement)].reverse().map(
    ({ key, horse, isoDate, country, photo }) => ({
      key,
      horse,
      isoDate,
      country,
      image: ACHIEVEMENT_PHOTOS[photo],
      imageAlt: tAchievements(`photos.${photo}`),
      category: tAchievements(`items.${key}.category`),
      race: tAchievements(`items.${key}.race`),
      venue: tAchievements(`items.${key}.venue`),
      detail: tAchievements(`items.${key}.detail`),
      date: longDate(isoDate),
    }),
  );

  const venues = {
    meydan: tCalendar("venues.meydan"),
    jebelali: tCalendar("venues.jebelali"),
    abudhabi: tCalendar("venues.abudhabi"),
    alain: tCalendar("venues.alain"),
    sharjah: tCalendar("venues.sharjah"),
  } satisfies Record<VenueKey, string>;

  const calendarEntries = CALENDAR_ENTRIES.map((entry) => ({
    ...entry,
    title: tCalendar(`races.${entry.key}.title`),
    horse: tCalendar(`races.${entry.key}.horse`),
  }));
  const chipDate = (
    iso: string,
    options: Pick<Intl.DateTimeFormatOptions, "day" | "month" | "weekday">,
  ) => format.dateTime(new Date(iso), { timeZone: "UTC", ...options });
  const calendarChips = calendarEntries.map((entry) => ({
    ...entry,
    weekday: chipDate(entry.iso, { weekday: "short" }),
    day: chipDate(entry.iso, { day: "numeric" }),
    month: chipDate(entry.iso, { month: "short" }),
  }));

  const members = TEAM_KEYS.map((key, i) => ({
    key,
    number: format.number(i + 1, { minimumIntegerDigits: 2 }),
    name: tTeam(`members.${key}.name`),
    role: tTeam(`members.${key}.role`),
    bio: tTeam(`members.${key}.bio`),
    image: TEAM_PHOTOS[key],
    alt: TEAM_PHOTOS[key] ? tTeam(`members.${key}.alt`) : undefined,
  }));

  return (
    <main className="flex flex-1 flex-col bg-background">
      <Hero
        brandLine={t("brandLine")}
        countries={countries}
        slides={slides}
        ctas={{ primary: t("cta.primary"), secondary: t("cta.secondary") }}
        labels={{ region: t("controls.region") }}
      />
      <Marquee
        label={tMarquee("label")}
        items={tMarquee.raw("items") as string[]}
      />
      <Achievements
        heading={tAchievements("heading")}
        intro={tAchievements("intro")}
        items={achievements}
        viewAllLabel={tAchievements("viewAll")}
      />
      <About
        eyebrow={tAbout("eyebrow")}
        heading={tAbout("heading")}
        paragraphs={tAbout.raw("paragraphs") as string[]}
        cta={tAbout("cta")}
        images={{
          main: tAbout("images.main"),
          secondary: tAbout("images.secondary"),
          mainCaption: tAbout("images.mainCaption"),
        }}
        stats={[
          { value: COUNTRY_CODES.length, label: tAbout("stats.countries") },
          { value: horseCount, label: tAbout("stats.horses") },
          { value: ACHIEVEMENTS.length, label: tAbout("stats.wins") },
          { value: groupOneWins, label: tAbout("stats.group1") },
        ]}
      />
      <Sponsors
        label={tSponsors("label")}
        items={tSponsors.raw("items") as string[]}
      />
      <Team
        eyebrow={tTeam("eyebrow")}
        heading={tTeam("heading")}
        intro={tTeam("intro")}
        cta={tTeam("cta")}
        photoSoon={tTeam("photoSoon")}
        comingSoon={tCommon("comingSoon")}
        rail={{
          region: tTeam("rail.region"),
          previous: tTeam("rail.previous"),
          next: tTeam("rail.next"),
        }}
        members={members}
      />
      <RaceCalendar
        eyebrow={tCalendar("eyebrow")}
        heading={tCalendar("heading")}
        intro={tCalendar("intro")}
        cta={tCalendar("cta")}
        venues={venues}
        entries={calendarEntries}
        chips={calendarChips}
        labels={{
          openInNewTab: tCalendar("labels.openInNewTab"),
          comingSoon: tCommon("comingSoon"),
          raceCard: tCalendar("labels.raceCard"),
          race: tCalendar("labels.race"),
          trial: tCalendar("labels.trial"),
          seasonCalendar: tCalendar("labels.seasonCalendar"),
          previousMonth: tCalendar("labels.previousMonth"),
          nextMonth: tCalendar("labels.nextMonth"),
          meetings: tCalendar("labels.meetings"),
          noRuns: tCalendar("labels.noRuns"),
          legendRace: tCalendar("labels.legendRace"),
          legendTrial: tCalendar("labels.legendTrial"),
        }}
      />
      <News
        eyebrow={tNews("eyebrow")}
        heading={tNews("heading")}
        intro={tNews("intro")}
        cta={tNews("cta")}
        comingSoon={tCommon("comingSoon")}
        stories={stories}
      />
      <Contact
        eyebrow={tContact("eyebrow")}
        heading={tContact("heading")}
        intro={tContact("intro")}
        whatsapp={{
          label: tContact("whatsapp.label"),
          hint: tContact("whatsapp.hint"),
        }}
        instagram={{
          label: tContact("instagram.label"),
          hint: tContact("instagram.hint"),
        }}
        openInNewTab={tCalendar("labels.openInNewTab")}
        reply={tContact("reply")}
        visit={{
          title: tContact("visit.title"),
          text: tContact("visit.text"),
          cta: tContact("visit.cta"),
          image: trainer,
          alt: tContact("visit.alt"),
        }}
      />
    </main>
  );
}
