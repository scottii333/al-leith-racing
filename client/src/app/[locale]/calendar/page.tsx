import type { Metadata } from "next";
import {
  getFormatter,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";

import { RaceDayList } from "@/components/calendar/RaceDayList";
import { SeasonStrip } from "@/components/calendar/SeasonStrip";
import { Marquee } from "@/components/home/Marquee";
import { ContactCta } from "@/components/shared/ContactCta";
import { PageHeader } from "@/components/shared/PageHeader";
import { Reveal } from "@/components/shared/Reveal";
import { RACING_COUNTRIES } from "@/lib/countries";
import { buildRaceDays, buildSeason } from "@/lib/race-days";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { STABLE_STATS } from "@/lib/stable-stats";

const COUNTRY_CODES = { uae: "AE", uk: "GB", france: "FR" } as const;

async function pageNumbers(locale: string) {
  const tWins = await getTranslations({ locale, namespace: "achievements" });
  const format = await getFormatter({ locale });
  const days = buildRaceDays((path) => tWins(path), format);
  return {
    days,
    format,
    numbers: {
      wins: STABLE_STATS.wins,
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
  return {
    title: t("metaTitle"),
    description: t("metaDescription", numbers),
    alternates: localeAlternates(locale, "/calendar"),
  };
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

  const season = buildSeason(days, format);
  const monthName = (month: string, withYear = false) =>
    format.dateTime(
      new Date(`${month}-15T12:00:00Z`),
      withYear
        ? { timeZone: "UTC", month: "long", year: "numeric" }
        : { timeZone: "UTC", month: "long" },
    );
  const strip = season.map((month) => ({
    ...month,
    ariaLabel: t("strip.month", {
      month: monthName(month.month),
      year: month.year,
      count: month.days.length,
    }),
  }));

  // Newest month first, its days newest first — the same order as the strip read backwards.
  const months = [...season]
    .reverse()
    .filter((month) => month.days.length > 0)
    .map((month) => ({
      month: month.month,
      name: monthName(month.month),
      year: month.year,
      count: t("days.wins", { count: month.days.length }),
      days: [...month.days].reverse(),
    }));

  const pageUrl = new URL(`/${locale}/calendar`, SITE_URL).toString();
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
          itemListElement: days.map((day, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "SportsEvent",
              name: day.race,
              url: `${pageUrl}#day-${day.key}`,
              startDate: day.isoDate,
              sport: "Horse racing",
              description: `${day.horse}: ${day.detail}`,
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
          items={days.map((day) => `${day.shortDate} · ${day.venue}`)}
          compact
        />
      </div>

      <SeasonStrip
        heading={t("strip.heading")}
        intro={t("strip.intro", {
          first: monthName(season[0].month, true),
          last: monthName(season[season.length - 1].month, true),
        })}
        countries={RACING_COUNTRIES.map((code) => ({
          code,
          name: t(`strip.countries.${code}`),
        }))}
        months={strip}
      />

      <RaceDayList
        heading={t("days.heading")}
        months={months}
        labels={{ won: t("days.won"), report: t("days.report") }}
        reportLabel={(day) =>
          t("days.reportLabel", { horse: day.horse, venue: day.venue })
        }
      />

      <Reveal className="mx-auto mt-24 max-w-6xl px-4 sm:px-6 lg:px-8">
        <section
          aria-labelledby="upcoming-heading"
          className="keep-light relative border border-accent/40 bg-beige-100/50 p-6 before:pointer-events-none before:absolute before:inset-1.5 before:border before:border-accent/20 sm:p-10 dark:bg-beige-100"
        >
          <h2
            id="upcoming-heading"
            className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
          >
            {t("upcoming.heading")}
          </h2>
          <p className="mt-3 max-w-xl text-base text-foreground/80">
            {t("upcoming.text")}
          </p>
        </section>
      </Reveal>

      <ContactCta
        heading={tCta("heading")}
        text={tCta("text")}
        cta={tCta("cta")}
      />
    </main>
  );
}
