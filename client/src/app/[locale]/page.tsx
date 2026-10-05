import type { StaticImageData } from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Achievements } from "@/components/home/Achievements";
import { Hero, type HeroSlideKey } from "@/components/home/Hero";
import { Marquee } from "@/components/home/Marquee";
import type { CountryCode } from "@/components/home/Flags";
import champion from "../../../public/images/champ.jpg";
import racing from "../../../public/images/racing.jpg";
import trainer from "../../../public/images/trainer.jpg";

const SLIDE_KEYS: HeroSlideKey[] = ["racing", "trainer", "champion"];
const COUNTRY_CODES: CountryCode[] = ["uae", "uk", "france"];

// Oldest to newest, so the roadmap reads as a season's progress toward today.
const ACHIEVEMENT_KEYS = ["vercors", "thunder", "yechance"] as const;
const ACHIEVEMENTS: Record<
  (typeof ACHIEVEMENT_KEYS)[number],
  { country: CountryCode; isoDate: string; image: StaticImageData }
> = {
  vercors: { country: "uae", isoDate: "2026-03-06", image: racing },
  thunder: { country: "uae", isoDate: "2026-03-15", image: trainer },
  yechance: { country: "france", isoDate: "2026-10-04", image: champion },
};

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "hero" });
  const tMarquee = await getTranslations({ locale, namespace: "marquee" });
  const tAchievements = await getTranslations({
    locale,
    namespace: "achievements",
  });

  const countries = COUNTRY_CODES.map((code) => ({
    code,
    label: t(`countries.${code}`),
  }));

  const slides = SLIDE_KEYS.map((key, i) => {
    const label = t(`slides.${key}.label`);
    return {
      key,
      label,
      eyebrow: t(`slides.${key}.eyebrow`),
      title: t(`slides.${key}.title`),
      description: t(`slides.${key}.description`),
      alt: t(`slides.${key}.alt`),
      positionLabel: t("controls.slideLabel", {
        current: i + 1,
        total: SLIDE_KEYS.length,
      }),
      goToLabel: t("controls.goTo", { name: label }),
    };
  });

  const achievements = ACHIEVEMENT_KEYS.map((key) => ({
    key,
    country: ACHIEVEMENTS[key].country,
    isoDate: ACHIEVEMENTS[key].isoDate,
    image: ACHIEVEMENTS[key].image,
    imageAlt: tAchievements(`items.${key}.imageAlt`),
    category: tAchievements(`items.${key}.category`),
    horse: tAchievements(`items.${key}.horse`),
    race: tAchievements(`items.${key}.race`),
    venue: tAchievements(`items.${key}.venue`),
    detail: tAchievements(`items.${key}.detail`),
    date: tAchievements(`items.${key}.date`),
  }));

  return (
    <main className="flex flex-1 flex-col bg-background">
      <Hero
        brandLine={t("brandLine")}
        countries={countries}
        slides={slides}
        ctas={{ primary: t("cta.primary"), secondary: t("cta.secondary") }}
        labels={{ region: t("controls.region") }}
      />
      <Marquee
        label={tMarquee("label")}
        items={tMarquee.raw("items") as string[]}
      />
      <Achievements
        heading={tAchievements("heading")}
        intro={tAchievements("intro")}
        items={achievements}
        viewAllLabel={tAchievements("viewAll")}
      />
    </main>
  );
}
