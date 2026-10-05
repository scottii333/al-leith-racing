import { getTranslations, setRequestLocale } from "next-intl/server";

import { Hero, type HeroSlideKey } from "@/components/home/Hero";
import { Marquee } from "@/components/home/Marquee";
import type { CountryCode } from "@/components/home/Flags";

const SLIDE_KEYS: HeroSlideKey[] = ["racing", "trainer", "champion"];
const COUNTRY_CODES: CountryCode[] = ["uae", "uk", "france"];

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "hero" });
  const tMarquee = await getTranslations({ locale, namespace: "marquee" });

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
    </main>
  );
}
