import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Marquee } from "@/components/shared/Marquee";
import { TeamStage } from "@/components/team/TeamStage";
import { HOME_COUNTRY, RACING_COUNTRIES } from "@/lib/countries";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { ContactCta } from "@/components/shared/ContactCta";
import {
  countryStats,
  HORSES_TEXT,
  LIBYA_STABLE,
  STABLE_STATS,
} from "@/lib/stable-stats";
import { horseCount } from "@/lib/horses";
import { TEAM_KEYS, TEAM_PHOTOS, type TeamKey } from "@/lib/team";
import { localePath } from "@/lib/locale-path";

const numbers = {
  people: TEAM_KEYS.length,
  horses: HORSES_TEXT,
  stables: STABLE_STATS.stables,
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "teamPage" });
  return pageMetadata({
    locale,
    path: "/team",
    title: t("metaTitle"),
    description: t("metaDescription", numbers),
  });
}

export default async function TeamPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const tCta = await getTranslations({ locale, namespace: "contactCta" });
  const t = await getTranslations({ locale, namespace: "teamPage" });
  const tCountries = await getTranslations({
    locale,
    namespace: "aboutPage.countries.names",
  });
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
    summary: t("summary", {
      stables: countryStats(code).stables.length,
      horses: countryStats(code).horses,
    }),
    stables: countryStats(code).stables.map((stable) => ({
      key: stable.trainers.join("-"),
      people: stable.trainers.map(person),
      count: t("count", { count: horseCount(stable) }),
      horses: stable.horses.map(({ name }) => ({ name })),
    })),
  }));

  const pageUrl = new URL(`/${locale}/team`, SITE_URL).toString();
  const homeUrl = new URL(localePath(locale), SITE_URL).toString();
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
            .flatMap((country) =>
              country.stables.flatMap((stable) => stable.people),
            )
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
                worksFor: {
                  "@type": "SportsOrganization",
                  name: "Al Leith Racing",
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
            name: tNav("team"),
            item: pageUrl,
          },
        ],
      },
    ],
  };

  // The home stable in Libya, from the owner's figures; its trainer and horses aren't listed yet.
  const home = {
    country: HOME_COUNTRY,
    name: tCountries(HOME_COUNTRY),
    summary: t("libyaSummary", {
      stables: LIBYA_STABLE.stables,
      horses: LIBYA_STABLE.horses,
    }),
    note: t("libyaNote"),
  };

  // One flat list of stables for the stage; each country's heading rides on its first stable.
  const stables = countries.flatMap((country) =>
    country.stables.map((stable, i) => ({
      ...stable,
      country: country.country,
      countryName: country.name,
      countryHeading:
        i === 0 ? { title: country.name, summary: country.summary } : undefined,
    })),
  );
  const horseNames = stables.flatMap((stable) =>
    stable.horses.map((horse) => horse.name),
  );

  return (
    <main className="flex-1 bg-background pt-28 pb-24 sm:pt-32 lg:pt-36 lg:pb-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <header className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-end lg:gap-20">
          <h1 className="font-serif text-5xl leading-[0.95] min-[360px]:text-6xl font-semibold tracking-tight text-foreground sm:text-7xl lg:text-8xl">
            {t("heading")}
          </h1>
          <div>
            <p className="max-w-[52ch] text-lg text-pretty text-foreground/80">
              {t("lead", numbers)}
            </p>
          </div>
        </div>
      </header>

      <div className="mt-16 border-y border-foreground/15 py-2 lg:mt-20">
        <Marquee
          label={t("marquee")}
          items={horseNames.map((label) => ({ label, icon: "horse" as const }))}
          compact
        />
      </div>

      <div className="mt-16 lg:mt-24">
        <TeamStage
          stables={stables}
          home={home}
          countries={[
            home,
            ...countries.map(({ country, name, summary }) => ({
              country,
              name,
              summary,
            })),
          ]}
          labels={{
            horses: t("horsesHeading"),
            of: t("of"),
            index: t("index"),
            number: t("table.number"),
            horse: t("table.horse"),
          }}
        />
      </div>
      <ContactCta
        heading={tCta("heading")}
        text={tCta("text")}
        cta={tCta("cta")}
      />
    </main>
  );
}
