import type { Metadata } from "next";
import {
  getFormatter,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";

import { AchievementsTrail } from "@/components/achievements/AchievementsTrail";
import { Marquee } from "@/components/shared/Marquee";
import { PageHeader } from "@/components/shared/PageHeader";
import { ACHIEVEMENT_PHOTOS } from "@/lib/achievement-photos";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { formatLongDate } from "@/lib/dates";
import { pageMetadata, SITE_URL, titleWithBrand } from "@/lib/seo";
import { raceDescription, raceEventFields } from "@/lib/structured-data";
import { ContactCta } from "@/components/shared/ContactCta";
import { OWNER_RESULTS, STABLE_STATS } from "@/lib/stable-stats";
import { AchievementsSummary } from "@/components/achievements/AchievementsSummary";
import { localePath } from "@/lib/locale-path";

const numbers = {
  wins: STABLE_STATS.recordedWins,
  uae: OWNER_RESULTS.uae.wins,
  uk: OWNER_RESULTS.europe.ukWins,
  france: OWNER_RESULTS.europe.franceWins,
  // Not one of the stable's own countries, so counted straight from the wins.
  morocco: ACHIEVEMENTS.filter((win) => win.country === "morocco").length,
};

const COUNTRY_NAMES = {
  uae: "AE",
  uk: "GB",
  france: "FR",
  morocco: "MA",
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "achievementsPage" });
  return pageMetadata({
    locale,
    path: "/achievements",
    title: t("metaTitle"),
    description: t("metaDescription", numbers),
  });
}

export default async function AchievementsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const tCta = await getTranslations({ locale, namespace: "contactCta" });
  const t = await getTranslations({ locale, namespace: "achievementsPage" });
  const tWins = await getTranslations({ locale, namespace: "achievements" });
  const format = await getFormatter({ locale });

  // Newest first, like the homepage roadmap.
  const wins = [...ACHIEVEMENTS].reverse().map((win) => ({
    key: win.key,
    horse: win.horse,
    isoDate: win.isoDate,
    country: win.country,
    date: formatLongDate(format, win.isoDate),
    race: tWins(`items.${win.key}.race`),
    venue: tWins(`items.${win.key}.venue`),
    category: tWins(`items.${win.key}.category`),
    detail: tWins(`items.${win.key}.detail`),
    image: ACHIEVEMENT_PHOTOS[win.photo],
    imageAlt: tWins(`photos.${win.photo}`),
    facts: Object.entries(
      tWins.raw(`items.${win.key}.facts`) as Record<string, string>,
    ).map(([key, value]) => ({
      key,
      label: tWins(`factLabels.${key}`),
      value,
    })),
  }));

  // Each race won, once, newest first.
  const raceNames = [...new Set(wins.map((win) => win.race))];

  const pageUrl = new URL(`/${locale}/achievements`, SITE_URL).toString();
  const homeUrl = new URL(localePath(locale), SITE_URL).toString();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: titleWithBrand(t("metaTitle")),
        url: pageUrl,
        description: t("metaDescription", numbers),
        inLanguage: locale,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: wins.map((win, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "SportsEvent",
              name: win.race,
              url: `${pageUrl}#win-${win.key}`,
              startDate: win.isoDate,
              ...raceEventFields(win),
              sport: "Horse racing",
              description: raceDescription(win),
              location: {
                "@type": "Place",
                name: win.venue,
                address: {
                  "@type": "PostalAddress",
                  addressCountry: COUNTRY_NAMES[win.country],
                },
              },
            },
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Al Leith Racing",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: tNav("achievements"),
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <main className="flex-1 bg-background pt-28 pb-20 sm:pt-32 lg:pt-36 lg:pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PageHeader
        heading={t("heading")}
        lead={t("lead", numbers)}
        photos={(
          ["abbayePresentation", "vercorsMeydan", "alLaithAlAin"] as const
        ).map((key) => ({
          image: ACHIEVEMENT_PHOTOS[key],
          alt: tWins(`photos.${key}`),
        }))}
      />
      <AchievementsSummary
        label={t("summary.label")}
        items={[
          {
            key: "uae",
            value: OWNER_RESULTS.uae.wins,
            title: t("summary.uae.title"),
            text: t.rich("summary.uae.text", {
              ...OWNER_RESULTS.uae,
              prize: (chunks) => (
                <strong className="font-semibold text-accent dark:text-red-400">
                  {chunks}
                </strong>
              ),
            }),
          },
          {
            key: "europe",
            value:
              OWNER_RESULTS.europe.franceWins + OWNER_RESULTS.europe.ukWins,
            title: t("summary.europe.title"),
            text: t("summary.europe.text", OWNER_RESULTS.europe),
          },
          {
            key: "countries",
            value: STABLE_STATS.countries,
            title: t("summary.countries.title"),
            text: t("summary.countries.text"),
          },
        ]}
      />
      <div className="mt-16 border-y border-foreground/15 py-2 lg:mt-20">
        <Marquee
          label={t("marquee")}
          items={raceNames.map((label) => ({ label, icon: "trophy" as const }))}
          compact
        />
      </div>
      <section
        aria-label={t("roadmap.heading")}
        className="mx-auto mt-16 max-w-6xl px-4 sm:px-6 lg:mt-24 lg:px-8"
      >
        <AchievementsTrail
          heading={t("roadmap.heading")}
          intro={t("roadmap.intro", numbers)}
          items={wins}
        />
      </section>
      <ContactCta
        heading={tCta("heading")}
        text={tCta("text")}
        cta={tCta("cta")}
      />
    </main>
  );
}
