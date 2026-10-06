import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHeader } from "@/components/shared/PageHeader";
import { TeamStables } from "@/components/team/TeamStables";
import { RACING_COUNTRIES } from "@/lib/countries";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { countryStats, STABLE_STATS } from "@/lib/stable-stats";
import { TEAM_KEYS, TEAM_PHOTOS, type TeamKey } from "@/lib/team";

const numbers = {
  people: TEAM_KEYS.length,
  horses: STABLE_STATS.horses,
  stables: STABLE_STATS.stables,
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "teamPage" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription", numbers),
    alternates: localeAlternates(locale, "/team"),
  };
}

export default async function TeamPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "teamPage" });
  const tCountries = await getTranslations({ locale, namespace: "aboutPage.countries.names" });
  const tTeam = await getTranslations({ locale, namespace: "team.members" });

  const person = (key: string) => {
    const image = TEAM_PHOTOS[key as TeamKey];
    return {
      key,
      name: tTeam(`${key}.name`),
      role: tTeam(`${key}.role`),
      bio: tTeam(`${key}.bio`),
      image,
      alt: image ? tTeam(`${key}.alt`) : undefined,
    };
  };

  const countries = RACING_COUNTRIES.map((code) => ({
    country: code,
    name: tCountries(code),
    stables: countryStats(code).stables.map((stable) => ({
      key: stable.trainers.join("-"),
      people: stable.trainers.map(person),
      count: t("count", { count: stable.horses.length }),
      horses: stable.horses.map(({ name, origin }) => ({ name, origin })),
    })),
  }));

  const pageUrl = new URL(`/${locale}/team`, SITE_URL).toString();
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
          itemListElement: countries
            .flatMap((country) => country.stables.flatMap((stable) => stable.people))
            .map((member, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "Person",
                name: member.name,
                jobTitle: member.role,
                description: member.bio,
                ...(member.image
                  ? { image: new URL(member.image.src, SITE_URL).toString() }
                  : {}),
                worksFor: { "@type": "SportsOrganization", name: "Al Leith Racing" },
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
    <main className="flex-1 bg-background pt-28 pb-20 sm:pt-32 lg:pt-36 lg:pb-28">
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
      <TeamStables
        countries={countries}
        labels={{ horses: t("horsesHeading"), photoSoon: t("photoSoon") }}
      />
    </main>
  );
}
