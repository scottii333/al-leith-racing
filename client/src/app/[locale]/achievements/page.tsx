import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";

import { BigWins } from "@/components/achievements/BigWins";
import { FormGuide } from "@/components/achievements/FormGuide";
import { PageHeader } from "@/components/shared/PageHeader";
import { ACHIEVEMENT_PHOTOS } from "@/lib/achievement-photos";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { formatLongDate } from "@/lib/dates";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { countryStats, STABLE_STATS } from "@/lib/stable-stats";

const numbers = {
  wins: STABLE_STATS.wins,
  uae: countryStats("uae").wins.length,
  uk: countryStats("uk").wins.length,
  france: countryStats("france").wins.length,
};

const COUNTRY_NAMES = { uae: "AE", uk: "GB", france: "FR" } as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "achievementsPage" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription", numbers),
    alternates: localeAlternates(locale, "/achievements"),
  };
}

export default async function AchievementsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "achievementsPage" });
  const tWins = await getTranslations({ locale, namespace: "achievements" });
  const format = await getFormatter({ locale });

  // Newest first on this page.
  const wins = [...ACHIEVEMENTS].reverse().map((win) => ({
    ...win,
    date: formatLongDate(format, win.isoDate),
    raceAt: t("formGuide.raceAt", {
      race: tWins(`items.${win.key}.race`),
      venue: tWins(`items.${win.key}.venue`),
    }),
    category: tWins(`items.${win.key}.category`),
    detail: tWins(`items.${win.key}.detail`),
  }));

  const bigWins = wins
    .filter((win) => win.bigAchievement)
    .map((win) => ({
      ...win,
      image: ACHIEVEMENT_PHOTOS[win.photo],
      imageAlt: tWins(`photos.${win.photo}`),
    }));

  const pageUrl = new URL(`/${locale}/achievements`, SITE_URL).toString();
  const homeUrl = new URL(`/${locale}`, SITE_URL).toString();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: t("metaTitle"),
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
              name: tWins(`items.${win.key}.race`),
              startDate: win.isoDate,
              sport: "Horse racing",
              description: `${win.horse}: ${win.detail}`,
              location: {
                "@type": "Place",
                name: tWins(`items.${win.key}.venue`),
                address: { "@type": "PostalAddress", addressCountry: COUNTRY_NAMES[win.country] },
              },
            },
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t("breadcrumb.home"), item: homeUrl },
          { "@type": "ListItem", position: 2, name: t("breadcrumb.current"), item: pageUrl },
        ],
      },
    ],
  };

  return (
    <main className="flex-1 bg-background pt-28 sm:pt-32 lg:pt-36">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PageHeader
        breadcrumb={{
          label: t("breadcrumb.label"),
          home: t("breadcrumb.home"),
          current: t("breadcrumb.current"),
        }}
        heading={t("heading")}
        lead={t("lead", numbers)}
      />
      <BigWins
        heading={t("bigWins.heading")}
        intro={t("bigWins.intro")}
        wins={bigWins}
      />
      <div className="mt-24 lg:mt-32">
        <FormGuide
          heading={t("formGuide.heading")}
          intro={t("formGuide.intro", numbers)}
          positionLabel={t("formGuide.position")}
          rows={wins}
        />
      </div>
    </main>
  );
}
