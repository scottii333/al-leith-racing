import type { Metadata } from "next";
import {
  getFormatter,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";

import { Marquee } from "@/components/shared/Marquee";
import { RaceCalendar } from "@/components/calendar/RaceCalendar";
import { WinsBand } from "@/components/calendar/WinsBand";
import { ContactCta } from "@/components/shared/ContactCta";
import { PageHeader } from "@/components/shared/PageHeader";
import { getRaceCalendar } from "@/lib/race-calendar";
import { buildRaceDays } from "@/lib/race-days";
import { pageMetadata, SITE_URL, titleWithBrand } from "@/lib/seo";
import { upcomingRaceEvents } from "@/lib/structured-data";
import { STABLE_STATS } from "@/lib/stable-stats";
import { localePath } from "@/lib/locale-path";

/**
 * Rebuilt once a day, so a race day drops off the upcoming list (and out of
 * the events search engines read) the day after it is run, without waiting
 * for the next deploy.
 */
export const revalidate = 86400;

/** The past wins in two numbers, for the one line that links to Achievements. */
async function winNumbers(locale: string) {
  const tWins = await getTranslations({ locale, namespace: "achievements" });
  const format = await getFormatter({ locale });
  const days = buildRaceDays((path) => tWins(path), format);
  return {
    wins: STABLE_STATS.recordedWins,
    courses: new Set(days.map((day) => day.venue)).size,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "calendarPage" });
  return pageMetadata({
    locale,
    path: "/calendar",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function CalendarPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "calendarPage" });
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const tCta = await getTranslations({ locale, namespace: "contactCta" });
  const format = await getFormatter({ locale });
  const numbers = await winNumbers(locale);
  const calendar = await getRaceCalendar(locale);

  const pageUrl = new URL(`/${locale}/calendar`, SITE_URL).toString();
  const homeUrl = new URL(localePath(locale), SITE_URL).toString();
  // This page is only about the races to come; the wins are described once,
  // on Achievements, so the two pages never compete for the same searches.
  const events = upcomingRaceEvents(calendar.entries, pageUrl);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: titleWithBrand(t("metaTitle")),
        url: pageUrl,
        description: t("metaDescription"),
        inLanguage: locale,
        ...(events.length > 0 && {
          mainEntity: {
            "@type": "ItemList",
            itemListElement: events.map((item, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item,
            })),
          },
        }),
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
            name: tNav("calendar"),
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
      <PageHeader heading={t("heading")} lead={t("lead")} />

      {calendar.entries.length > 0 && (
        <div className="mt-16 border-y border-foreground/15 py-2 lg:mt-20">
          <Marquee
            label={t("marquee")}
            items={calendar.entries.map((entry) => ({
              label: `${entry.weekday} ${entry.day} ${entry.month} · ${calendar.venues[entry.venue]}`,
              country: "uae" as const,
            }))}
            compact
          />
        </div>
      )}

      {/* The homepage's upcoming races, one race day at a time and without its link back here. */}
      <RaceCalendar
        {...calendar}
        cta={undefined}
        oneDayAtATime
        className="pb-0 sm:pb-0 lg:pb-0"
      />

      <WinsBand
        count={format.number(numbers.wins)}
        heading={t("wins.heading")}
        text={t("wins.text", { courses: numbers.courses })}
        cta={t("wins.cta")}
      />

      <ContactCta
        heading={tCta("heading")}
        text={tCta("text")}
        cta={tCta("cta")}
      />
    </main>
  );
}
