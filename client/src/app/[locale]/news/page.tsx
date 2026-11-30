import type { Metadata } from "next";
import {
  getFormatter,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";

import { Marquee } from "@/components/shared/Marquee";
import { NewsIndex } from "@/components/news/NewsIndex";
import { NewsLead } from "@/components/news/NewsLead";
import { ContactCta } from "@/components/shared/ContactCta";
import { PageHeader } from "@/components/shared/PageHeader";
import { buildRaceDays } from "@/lib/race-days";
import {
  absoluteUrl,
  getOrganizationNode,
  ORGANIZATION_ID,
  raceDescription,
  raceEventFields,
} from "@/lib/structured-data";
import { pageMetadata, SITE_URL, titleWithBrand } from "@/lib/seo";
import { STABLE_STATS } from "@/lib/stable-stats";
import { localePath } from "@/lib/locale-path";

const COUNTRY_CODES = {
  uae: "AE",
  uk: "GB",
  france: "FR",
  morocco: "MA",
} as const;
const numbers = { wins: STABLE_STATS.recordedWins };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "newsPage" });
  return pageMetadata({
    locale,
    path: "/news",
    title: t("metaTitle"),
    description: t("metaDescription", numbers),
  });
}

export default async function NewsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "newsPage" });
  const tNews = await getTranslations({ locale, namespace: "news" });
  const tWins = await getTranslations({ locale, namespace: "achievements" });
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const tCta = await getTranslations({ locale, namespace: "contactCta" });
  const format = await getFormatter({ locale });

  // One report per confirmed win, newest first, each written from the official result.
  const reports = buildRaceDays((path) => tWins(path), format).map(
    (day, i) => ({
      ...day,
      headline: tNews("headline", { horse: day.horse, venue: day.venue }),
      number: format.number(i + 1, { minimumIntegerDigits: 2 }),
    }),
  );
  const [lead, ...rest] = reports;

  const pageUrl = new URL(`/${locale}/news`, SITE_URL).toString();
  const homeUrl = new URL(localePath(locale), SITE_URL).toString();
  const organization = await getOrganizationNode(locale);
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
          itemListElement: reports.map((report, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "NewsArticle",
              headline: report.headline,
              url: `${pageUrl}#report-${report.key}`,
              mainEntityOfPage: `${pageUrl}#report-${report.key}`,
              datePublished: report.isoDate,
              dateModified: report.isoDate,
              image: absoluteUrl(report.newsImage.src),
              articleBody: report.detail,
              inLanguage: locale,
              author: { "@id": ORGANIZATION_ID },
              publisher: { "@id": ORGANIZATION_ID },
              about: {
                "@type": "SportsEvent",
                name: report.race,
                startDate: report.isoDate,
                ...raceEventFields(report),
                sport: "Horse racing",
                description: raceDescription(report),
                location: {
                  "@type": "Place",
                  name: report.venue,
                  address: {
                    "@type": "PostalAddress",
                    addressCountry: COUNTRY_CODES[report.country],
                  },
                },
              },
            },
          })),
        },
      },
      organization,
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
            name: tNav("news"),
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

      <div className="mt-16 border-y border-foreground/15 py-2 lg:mt-20">
        <Marquee
          label={t("marquee")}
          items={reports.map((report) => ({
            label: report.headline,
            icon: "news" as const,
          }))}
          compact
        />
      </div>

      <NewsLead
        report={lead}
        headline={lead.headline}
        labels={{ latest: t("latest"), category: tNews("category") }}
      />

      <NewsIndex
        heading={t("index.heading")}
        intro={t("index.intro", { count: rest.length })}
        category={tNews("category")}
        reports={rest}
      />

      <ContactCta
        heading={tCta("heading")}
        text={tCta("text")}
        cta={tCta("cta")}
      />
    </main>
  );
}
