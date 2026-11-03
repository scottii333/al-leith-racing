import type { Metadata } from "next";
import {
  getFormatter,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";

import { RaceDayList } from "@/components/calendar/RaceDayList";
import { Marquee } from "@/components/shared/Marquee";
import { RaceCalendar } from "@/components/calendar/RaceCalendar";
import { ContactCta } from "@/components/shared/ContactCta";
import { PageHeader } from "@/components/shared/PageHeader";
import { getRaceCalendar } from "@/lib/race-calendar";
import { buildRaceDays, groupByMonth } from "@/lib/race-days";
import { pageMetadata, SITE_URL, titleWithBrand } from "@/lib/seo";
import { raceDescription, raceEventFields } from "@/lib/structured-data";
import { STABLE_STATS } from "@/lib/stable-stats";

const COUNTRY_CODES = {
  uae: "AE",
  uk: "GB",
  france: "FR",
  morocco: "MA",
} as const;

async function pageNumbers(locale: string) {
  const tWins = await getTranslations({ locale, namespace: "achievements" });
  const format = await getFormatter({ locale });
  const days = buildRaceDays((path) => tWins(path), format);
  return {
    days,
    format,
    numbers: {
      wins: STABLE_STATS.recordedWins,
      courses: new Set(days.map((day) => day.venue)).size,
    },
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "calendarPage" });
  const { numbers } = await pageNumbers(locale);
  return pageMetadata({
    locale,
    path: "/calendar",
    title: t("metaTitle"),
    description: t("metaDescription", numbers),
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
  const { days, format, numbers } = await pageNumbers(locale);

  const calendar = await getRaceCalendar(locale);

  // Newest month first, its days newest first.
  const months = groupByMonth(days, format).map((month) => ({
    ...month,
    name: format.dateTime(new Date(`${month.month}-15T12:00:00Z`), {
      timeZone: "UTC",
      month: "long",
    }),
    count: t("days.wins", { count: month.days.length }),
  }));

  const pageUrl = new URL(`/${locale}/calendar`, SITE_URL).toString();
  const homeUrl = new URL(`/${locale}`, SITE_URL).toString();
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
          itemListElement: days.map((day, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "SportsEvent",
              name: day.race,
              url: `${pageUrl}#day-${day.key}`,
              startDate: day.isoDate,
              ...raceEventFields(day),
              sport: "Horse racing",
              description: raceDescription(day),
              location: {
                "@type": "Place",
                name: day.venue,
                address: {
                  "@type": "PostalAddress",
                  addressCountry: COUNTRY_CODES[day.country],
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
      <PageHeader heading={t("heading")} lead={t("lead", numbers)} />

      <div className="mt-16 border-y border-foreground/15 py-2 lg:mt-20">
        <Marquee
          label={t("marquee")}
          items={days.map((day) => ({
            label: `${day.shortDate} · ${day.venue}`,
            country: day.country,
          }))}
          compact
        />
      </div>

      {/* The same upcoming races as the homepage, minus its link back to this page. */}
      <RaceCalendar
        {...calendar}
        cta={undefined}
        className="pb-0 sm:pb-0 lg:pb-0"
      />

      <RaceDayList
        heading={t("days.heading")}
        months={months}
        labels={{ won: t("days.won"), report: t("days.report") }}
        reportLabel={(day) =>
          t("days.reportLabel", { horse: day.horse, venue: day.venue })
        }
      />

      <ContactCta
        heading={tCta("heading")}
        text={tCta("text")}
        cta={tCta("cta")}
      />
    </main>
  );
}
