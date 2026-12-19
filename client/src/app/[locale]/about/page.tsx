import type { Metadata } from "next";
import {
  getFormatter,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";

import { AboutCountries } from "@/components/about/AboutCountries";
import { AboutEnquiries } from "@/components/about/AboutEnquiries";
import { AboutIdentity } from "@/components/about/AboutIdentity";
import { AboutIntro } from "@/components/about/AboutIntro";
import { AboutMilestones } from "@/components/about/AboutMilestones";
import { AboutWork } from "@/components/about/AboutWork";
import { Marquee } from "@/components/shared/Marquee";
import { ContactCta } from "@/components/shared/ContactCta";
import { ACHIEVEMENT_PHOTOS } from "@/lib/achievement-photos";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { CONCERNS } from "@/lib/contact-fields";
import { HOME_COUNTRY, RACING_COUNTRIES } from "@/lib/countries";
import { formatLongDate } from "@/lib/dates";
import { JUMPING_PHOTOS } from "@/lib/leith-jumping";
import { ORGANIZATION_ID, organizationNode } from "@/lib/structured-data";
import { horseCount } from "@/lib/horses";
import { withFlags } from "@/lib/racecourses";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import {
  countryStats,
  HORSES_TEXT,
  LIBYA_STABLE,
  STABLE_STATS,
} from "@/lib/stable-stats";
import abbaye from "../../../../public/images/wins/miss-yechance-prix-de-labbaye-presentation.jpg";
import presentation from "../../../../public/images/stable/abu-dhabi-trophy-presentation.jpg";
import gallop from "../../../../public/images/stable/chestnut-racehorse-gallop.jpg";
import { localePath } from "@/lib/locale-path";

/** The wins told as milestones, oldest first (each from the official result). */
const MILESTONES = [
  "yechanceCatterick",
  "rakaan",
  "alLaith",
  "yechanceDubai",
  "thunder",
  "yechanceNewbury",
  "yechance",
  "spareo",
] as const;
/** The four parts of the stable's work, the page that shows each, and its photo. */
const WORK = [
  { key: "thoroughbreds", href: "/achievements", photo: "yechanceYork" },
  { key: "arabians", href: "/achievements#win-alLaith", photo: "alLaithAlAin" },
  { key: "trainers", href: "/team", photo: "antrimMeydan" },
  { key: "jumping", href: "/leith-jumping", photo: "crestBanner" },
] as const;
const crestBanner = JUMPING_PHOTOS.find(
  (photo) => photo.key === "crestBanner",
)!;

const numbers = {
  horses: HORSES_TEXT,
  stables: STABLE_STATS.stables,
  countries: STABLE_STATS.countries,
  wins: STABLE_STATS.wins,
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "aboutPage" });
  return pageMetadata({
    locale,
    path: "/about",
    title: t("metaTitle"),
    description: t("metaDescription", numbers),
  });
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
  const tPhotos = await getTranslations({
    locale,
    namespace: "achievements.photos",
  });
  const tJumping = await getTranslations({
    locale,
    namespace: "leithJumpingPage.photos",
  });
  const tImages = await getTranslations({ locale, namespace: "about.images" });
  const tConcerns = await getTranslations({
    locale,
    namespace: "contactPage.concerns",
  });
  const format = await getFormatter({ locale });
  const list = (items: string[]) => format.list(items, { type: "conjunction" });

  // Libya first: the home stable, counted from the owner's figures (no lists yet).
  const libya = {
    country: HOME_COUNTRY,
    name: t(`countries.names.${HOME_COUNTRY}`),
    horses: LIBYA_STABLE.horses,
    horsesSuffix: "+",
    stables: LIBYA_STABLE.stables,
    note: t("countries.libyaNote"),
  };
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
        count: tCount("count", { count: horseCount(stable) }),
      })),
    };
  });

  const milestones = MILESTONES.map((key) => {
    const win = ACHIEVEMENTS.find((item) => item.key === key)!;
    return {
      key,
      isoDate: win.isoDate,
      date: formatLongDate(format, win.isoDate),
      year: format.dateTime(new Date(win.isoDate), {
        year: "numeric",
        numberingSystem: "latn",
      }),
      image: ACHIEVEMENT_PHOTOS[win.photo],
      imageAlt: tPhotos(win.photo),
      title: t(`milestones.items.${key}.title`),
      text: t(`milestones.items.${key}.text`),
      href: `/achievements#win-${key}`,
    };
  });

  const pageUrl = new URL(`/${locale}/about`, SITE_URL).toString();
  const homeUrl = new URL(localePath(locale), SITE_URL).toString();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        name: t("metaTitle"),
        url: pageUrl,
        description: t("metaDescription", numbers),
        inLanguage: locale,
        mainEntity: { "@id": ORGANIZATION_ID },
      },
      organizationNode(t("lead", numbers)),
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
          items={withFlags(tMarquee.raw("items") as string[])}
          compact
        />
      </div>

      <AboutIdentity
        eyebrow={t("identity.eyebrow")}
        heading={t("identity.heading")}
        crestAlt={t("identity.crestAlt")}
        photo={{ image: presentation, alt: tImages("main") }}
        facts={(["owner", "names", "crest", "manager"] as const).map((key) => ({
          key,
          label: t(`identity.facts.${key}.label`),
          value: t(`identity.facts.${key}.value`),
        }))}
        stats={[
          { key: "countries", value: STABLE_STATS.countries },
          { key: "horses", value: STABLE_STATS.horses, suffix: "+" },
          { key: "stables", value: STABLE_STATS.stables },
          { key: "wins", value: STABLE_STATS.wins },
          { key: "group1", value: STABLE_STATS.groupOneWins },
        ].map((stat) => ({ ...stat, label: t(`identity.stats.${stat.key}`) }))}
      />

      <AboutWork
        heading={t("work.heading")}
        intro={t("work.intro")}
        items={WORK.map(({ key, href, photo }) => ({
          key,
          href,
          ...(photo === "crestBanner"
            ? { image: crestBanner.image, imageAlt: tJumping("crestBanner") }
            : {
                image: ACHIEVEMENT_PHOTOS[photo],
                imageAlt: tPhotos(photo),
              }),
          title: t(`work.items.${key}.title`),
          text: t(`work.items.${key}.text`, numbers),
          cta: t(`work.items.${key}.cta`),
        }))}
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
          stableList: t("countries.stableList"),
        }}
        columns={[libya, ...columns]}
      />

      <AboutMilestones
        heading={t("milestones.heading")}
        intro={t("milestones.intro")}
        items={milestones}
      />

      <AboutEnquiries
        heading={t("enquiries.heading")}
        intro={t("enquiries.intro")}
        note={t("enquiries.note")}
        photo={{ image: gallop, alt: tImages("secondary") }}
        topics={CONCERNS.filter((key) => key !== "other").map((key) => ({
          key,
          label: tConcerns(key),
          href: `/contact?topic=${key}`,
        }))}
      />

      <ContactCta
        heading={tCta("heading")}
        text={tCta("text")}
        cta={tCta("cta")}
      />
    </main>
  );
}
