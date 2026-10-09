import type { Metadata } from "next";
import {
  getFormatter,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";

import { About } from "@/components/home/About";
import { Achievements } from "@/components/home/Achievements";
import { RaceCalendar } from "@/components/calendar/RaceCalendar";
import { Sponsors } from "@/components/home/Sponsors";
import { Contact } from "@/components/home/Contact";
import { News, type NewsStory } from "@/components/home/News";
import { Team } from "@/components/home/Team";
import { LeithJumping } from "@/components/home/LeithJumping";
import { Hero, type HeroSlideKey } from "@/components/home/Hero";
import { Marquee } from "@/components/shared/Marquee";
import {
  ACHIEVEMENT_PHOTO_FOCUS,
  ACHIEVEMENT_PHOTOS,
} from "@/lib/achievement-photos";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { formatLongDate } from "@/lib/dates";
import { absoluteUrl, getOrganizationNode } from "@/lib/structured-data";
import { localeAlternates } from "@/lib/seo";
import { withFlags } from "@/lib/racecourses";
import { getRaceCalendar } from "@/lib/race-calendar";
import { buildRaceDays } from "@/lib/race-days";
import { HORSES_TEXT, STABLE_STATS } from "@/lib/stable-stats";
import { TEAM_KEYS, TEAM_PHOTOS } from "@/lib/team";
import type { CountryCode } from "@/components/shared/Flags";
import jumpingFirst from "../../../public/images/leith-jumping/libyan-crest.jpg";
import jumpingSecond from "../../../public/images/leith-jumping/head-on.jpg";
import jumpingThird from "../../../public/images/leith-jumping/crest-banner.jpg";
import visitImage from "../../../public/images/stable/dirt-track-close-finish.jpg";

const SLIDE_KEYS: HeroSlideKey[] = ["racing", "trainer", "champion"];
const COUNTRY_CODES: CountryCode[] = ["libya", "uae", "uk", "france"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });
  const description = t("homeDescription", {
    horses: HORSES_TEXT,
    stables: STABLE_STATS.stables,
    wins: STABLE_STATS.wins,
  });
  return {
    description,
    alternates: localeAlternates(locale),
    openGraph: {
      type: "website",
      siteName: "Al Leith Racing",
      locale: locale === "ar" ? "ar_AR" : "en_US",
      alternateLocale: locale === "ar" ? ["en_US"] : ["ar_AR"],
      title: t("title"),
      description,
    },
    twitter: { card: "summary_large_image", title: t("title"), description },
  };
}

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
  const tContact = await getTranslations({ locale, namespace: "contact" });
  const tSocial = await getTranslations({ locale, namespace: "footer.social" });
  const tJumping = await getTranslations({ locale, namespace: "leithJumping" });
  const tNews = await getTranslations({ locale, namespace: "news" });
  const tCalendar = await getTranslations({ locale, namespace: "calendar" });
  const format = await getFormatter({ locale });
  const tTeam = await getTranslations({ locale, namespace: "team" });
  const tAbout = await getTranslations({ locale, namespace: "about" });
  const tAchievements = await getTranslations({
    locale,
    namespace: "achievements",
  });

  const longDate = (isoDate: string) => formatLongDate(format, isoDate);

  // News is built from the confirmed wins, newest first.
  const stories: NewsStory[] = buildRaceDays(
    (path) => tAchievements(path),
    format,
  )
    .slice(0, 4)
    .map((day) => ({
      key: day.key,
      isoDate: day.isoDate,
      image: day.image,
      date: day.date,
      category: tNews("category"),
      title: tNews("headline", { horse: day.horse, venue: day.venue }),
      excerpt: day.detail,
      alt: day.imageAlt,
      href: `/news#report-${day.key}`,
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
      goToLabel: t("controls.goTo", {
        number: String(i + 1).padStart(2, "0"),
        name: label,
      }),
    };
  });

  // Only the big wins go on the homepage, newest first; the full list is for the Achievements page.
  const achievements = [...ACHIEVEMENTS.filter((win) => win.bigAchievement)]
    .reverse()
    .map(({ key, horse, isoDate, country, photo }) => ({
      key,
      horse,
      isoDate,
      country,
      image: ACHIEVEMENT_PHOTOS[photo],
      imagePosition: ACHIEVEMENT_PHOTO_FOCUS[photo],
      imageAlt: tAchievements(`photos.${photo}`),
      category: tAchievements(`items.${key}.category`),
      race: tAchievements(`items.${key}.race`),
      venue: tAchievements(`items.${key}.venue`),
      detail: tAchievements(`items.${key}.detail`),
      date: longDate(isoDate),
    }));

  const calendar = await getRaceCalendar(locale);

  const members = TEAM_KEYS.map((key, i) => ({
    key,
    number: format.number(i + 1, { minimumIntegerDigits: 2 }),
    name: tTeam(`members.${key}.name`),
    role: tTeam(`members.${key}.role`),
    bio: tTeam(`members.${key}.bio`),
    image: TEAM_PHOTOS[key],
    alt: TEAM_PHOTOS[key] ? tTeam(`members.${key}.alt`) : undefined,
  }));

  const organization = await getOrganizationNode(locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      {
        "@type": "WebSite",
        "@id": `${absoluteUrl(`/${locale}`)}#website`,
        url: absoluteUrl(`/${locale}`),
        name: "Al Leith Racing",
        inLanguage: locale,
        publisher: { "@id": organization["@id"] },
      },
    ],
  };

  return (
    <main className="flex flex-1 flex-col bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Hero
        brandLine={t("brandLine")}
        countries={countries}
        slides={slides}
        ctas={{ primary: t("cta.primary"), secondary: t("cta.secondary") }}
        labels={{ region: t("controls.region") }}
      />
      <Marquee
        label={tMarquee("label")}
        items={withFlags(tMarquee.raw("items") as string[])}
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
          { value: STABLE_STATS.countries, label: tAbout("stats.countries") },
          {
            value: STABLE_STATS.horses,
            suffix: "+",
            label: tAbout("stats.horses"),
          },
          { value: STABLE_STATS.wins, label: tAbout("stats.wins") },
          { value: STABLE_STATS.groupOneWins, label: tAbout("stats.group1") },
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
        rail={{
          region: tTeam("rail.region"),
          previous: tTeam("rail.previous"),
          next: tTeam("rail.next"),
        }}
        members={members}
      />
      <LeithJumping
        eyebrow={tJumping("eyebrow")}
        heading={tJumping("heading")}
        text={tJumping("text")}
        cta={tJumping("cta")}
        slides={[jumpingFirst, jumpingSecond, jumpingThird].map((image, i) => ({
          image,
          alt: tJumping(`slides.${i}.alt`),
        }))}
        progressLabels={[1, 2, 3].map((current) =>
          tJumping("progress", { current, total: 3 }),
        )}
      />
      <RaceCalendar {...calendar} />
      <News
        eyebrow={tNews("eyebrow")}
        heading={tNews("heading")}
        intro={tNews("intro")}
        cta={tNews("cta")}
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
        socials={{
          instagram: tSocial("instagram"),
          tiktok: tSocial("tiktok"),
          facebook: tSocial("facebook"),
        }}
        followHint={tContact("instagram.hint")}
        openInNewTab={tCalendar("labels.openInNewTab")}
        reply={tContact("reply")}
        visit={{
          title: tContact("visit.title"),
          text: tContact("visit.text"),
          cta: tContact("visit.cta"),
          image: visitImage,
          alt: tContact("visit.alt"),
        }}
      />
    </main>
  );
}
