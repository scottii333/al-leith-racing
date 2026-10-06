import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";

import { AboutCountries } from "@/components/about/AboutCountries";
import { AboutExplore } from "@/components/about/AboutExplore";
import { AboutIntro } from "@/components/about/AboutIntro";
import { SiteLink } from "@/components/shared/SiteLink";
import { INSTAGRAM_URL } from "@/lib/contact";
import { RACING_COUNTRIES } from "@/lib/countries";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { countryStats, STABLE_STATS } from "@/lib/stable-stats";
import champion from "../../../../public/images/champ.jpg";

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
  const t = await getTranslations({ locale, namespace: "aboutPage" });
  const tWins = await getTranslations({ locale, namespace: "achievements.items" });
  const tTeam = await getTranslations({ locale, namespace: "team.members" });
  const format = await getFormatter({ locale });
  const list = (items: string[]) => format.list(items, { type: "conjunction" });

  const columns = RACING_COUNTRIES.map((code) => {
    const stats = countryStats(code);
    return {
      country: code,
      name: t(`countries.names.${code}`),
      horses: format.number(stats.horses),
      stables: format.number(stats.stables.length),
      wins: format.number(stats.wins.length),
      trainers: list(
        stats.stables.flatMap((stable) => stable.trainers.map((key) => tTeam(`${key}.name`))),
      ),
      courses: list([...new Set(stats.wins.map((win) => tWins(`${win.key}.venue`)))]),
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
          { "@type": "ListItem", position: 1, name: t("breadcrumb.home"), item: homeUrl },
          { "@type": "ListItem", position: 2, name: t("breadcrumb.about"), item: pageUrl },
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

      <AboutIntro
        breadcrumb={{
          label: t("breadcrumb.label"),
          home: t("breadcrumb.home"),
          about: t("breadcrumb.about"),
        }}
        heading={t("heading")}
        lead={t("lead", numbers)}
        quote={{
          text: t("quote.text"),
          name: t("quote.name"),
          context: t("quote.context"),
          imageAlt: t("quote.imageAlt"),
        }}
        image={champion}
      />

      <AboutCountries
        heading={t("countries.heading")}
        intro={t("countries.intro")}
        labels={{
          horses: t("countries.horses"),
          stables: t("countries.stables"),
          wins: t("countries.wins"),
          trainers: t("countries.trainers"),
          courses: t("countries.courses"),
        }}
        columns={columns}
      />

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

      <section
        aria-labelledby="about-contact"
        className="mx-auto mt-24 max-w-6xl px-4 pb-20 sm:px-6 lg:mt-32 lg:px-8 lg:pb-28"
      >
        <div className="flex flex-col items-start justify-between gap-6 border-t border-foreground/20 pt-10 sm:flex-row sm:items-end">
          <div>
            <h2
              id="about-contact"
              className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              {t("closing.heading")}
            </h2>
            <p className="mt-3 max-w-[50ch] text-pretty text-muted-foreground">
              {t("closing.text")}
            </p>
          </div>
          <SiteLink
            href="/contact"
            className="keep-light inline-flex h-12 shrink-0 items-center justify-center bg-primary px-7 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("closing.cta")}
          </SiteLink>
        </div>
      </section>
    </main>
  );
}
