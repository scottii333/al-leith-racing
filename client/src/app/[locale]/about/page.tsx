import type { Metadata } from "next";
import {
  getFormatter,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";

import { AboutCountries } from "@/components/about/AboutCountries";
import { AboutExplore } from "@/components/about/AboutExplore";
import { AboutIntro } from "@/components/about/AboutIntro";
import { Marquee } from "@/components/home/Marquee";
import { Reveal } from "@/components/shared/Reveal";
import { ContactCta } from "@/components/shared/ContactCta";
import { INSTAGRAM_URL } from "@/lib/contact";
import { RACING_COUNTRIES } from "@/lib/countries";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { countryStats, STABLE_STATS } from "@/lib/stable-stats";
import abbaye from "../../../../public/images/miss-yechance-prix-de-labbaye-presentation.jpg";

const numbers = {
  horses: STABLE_STATS.horses,
  stables: STABLE_STATS.stables,
  wins: STABLE_STATS.wins,
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "aboutPage" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription", numbers),
    alternates: localeAlternates(locale, "/about"),
  };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const tCta = await getTranslations({ locale, namespace: "contactCta" });
  const t = await getTranslations({ locale, namespace: "aboutPage" });
  const tWins = await getTranslations({
    locale,
    namespace: "achievements.items",
  });
  const tTeam = await getTranslations({ locale, namespace: "team.members" });
  const tCount = await getTranslations({ locale, namespace: "teamPage" });
  const tMarquee = await getTranslations({ locale, namespace: "marquee" });
  const format = await getFormatter({ locale });
  const list = (items: string[]) => format.list(items, { type: "conjunction" });

  const columns = RACING_COUNTRIES.map((code) => {
    const stats = countryStats(code);
    return {
      country: code,
      name: t(`countries.names.${code}`),
      horses: stats.horses,
      stables: stats.stables.length,
      wins: stats.wins.length,
      trainers: list(
        stats.stables.flatMap((stable) =>
          stable.trainers.map((key) => tTeam(`${key}.name`)),
        ),
      ),
      courses: list([
        ...new Set(stats.wins.map((win) => tWins(`${win.key}.venue`))),
      ]),
      stableList: stats.stables.map((stable) => ({
        key: stable.trainers.join("-"),
        trainers: list(stable.trainers.map((key) => tTeam(`${key}.name`))),
        count: tCount("count", { count: stable.horses.length }),
      })),
    };
  });

  const pageUrl = new URL(`/${locale}/about`, SITE_URL).toString();
  const homeUrl = new URL(`/${locale}`, SITE_URL).toString();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        name: t("metaTitle"),
        url: pageUrl,
        description: t("metaDescription", numbers),
        inLanguage: locale,
        mainEntity: { "@id": `${homeUrl}#organization` },
      },
      {
        "@type": "SportsOrganization",
        "@id": `${homeUrl}#organization`,
        name: "Al Leith Racing",
        alternateName: "Al Leith Racing Club",
        sport: "Horse racing",
        url: homeUrl,
        description: t("lead", numbers),
        sameAs: [INSTAGRAM_URL],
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
            name: tNav("about"),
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

      <AboutIntro
        heading={t("heading")}
        lead={t("lead", numbers)}
        quote={{
          text: t("quote.text"),
          name: t("quote.name"),
          context: t("quote.context"),
          imageAlt: t("quote.imageAlt"),
        }}
        image={abbaye}
      />

      <div className="mt-16 border-y border-foreground/15 py-2 lg:mt-20">
        <Marquee
          label={tMarquee("label")}
          items={tMarquee.raw("items") as string[]}
          compact
        />
      </div>

      <AboutCountries
        heading={t("countries.heading")}
        intro={t("countries.intro")}
        labels={{
          horses: t("countries.horses"),
          stables: t("countries.stables"),
          wins: t("countries.wins"),
          trainers: t("countries.trainers"),
          courses: t("countries.courses"),
          stableList: t("countries.stableList"),
        }}
        columns={columns}
      />

      <Reveal>
        <AboutExplore
          heading={t("explore.heading")}
          links={[
            {
              href: "/team",
              title: t("explore.team.title"),
              text: t("explore.team.text"),
              cta: t("explore.team.cta"),
            },
            {
              href: "/achievements",
              title: t("explore.achievements.title"),
              text: t("explore.achievements.text"),
              cta: t("explore.achievements.cta"),
            },
          ]}
        />
      </Reveal>

      <ContactCta
        heading={tCta("heading")}
        text={tCta("text")}
        cta={tCta("cta")}
      />
    </main>
  );
}
