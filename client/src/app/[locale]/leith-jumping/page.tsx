import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { JumpingGallery } from "@/components/leith-jumping/JumpingGallery";
import { Marquee } from "@/components/shared/Marquee";
import { LeithJumpingHero } from "@/components/leith-jumping/LeithJumpingHero";
import { ContactCta } from "@/components/shared/ContactCta";
import { Reveal } from "@/components/shared/Reveal";
import { JUMPING_PHOTOS } from "@/lib/leith-jumping";
import { pageMetadata } from "@/lib/seo";
import {
  absoluteUrl,
  getOrganizationNode,
  ORGANIZATION_ID,
} from "@/lib/structured-data";
import { localePath } from "@/lib/locale-path";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "leithJumpingPage" });
  return pageMetadata({
    locale,
    path: "/leith-jumping",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function LeithJumpingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "leithJumpingPage" });
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const tCta = await getTranslations({ locale, namespace: "contactCta" });

  const photos = JUMPING_PHOTOS.map(({ key, image }) => ({
    key,
    image,
    alt: t(`photos.${key}`),
  }));

  const pageUrl = absoluteUrl(`/${locale}/leith-jumping`);
  const organization = await getOrganizationNode(locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ImageGallery",
        name: t("metaTitle"),
        url: pageUrl,
        description: t("metaDescription"),
        inLanguage: locale,
        publisher: { "@id": ORGANIZATION_ID },
        associatedMedia: photos.map((photo) => ({
          "@type": "ImageObject",
          contentUrl: absoluteUrl(photo.image.src),
          description: photo.alt,
          width: photo.image.width,
          height: photo.image.height,
        })),
      },
      organization,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Al Leith Racing",
            item: absoluteUrl(localePath(locale)),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: tNav("leith-jumping"),
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <main className="flex-1 bg-background pt-16 pb-20 lg:pt-20 lg:pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <LeithJumpingHero
        eyebrow={t("eyebrow")}
        heading={t("heading")}
        lead={t("lead")}
        cta={t("hero.cta")}
        count={t("hero.count", { count: photos.length })}
        photos={[
          JUMPING_PHOTOS[1], // tall
          JUMPING_PHOTOS[0], // wide
          JUMPING_PHOTOS[2], // small
        ]}
      />

      <div className="border-b border-foreground/15 py-2">
        <Marquee
          label={t("marquee.label")}
          items={(t.raw("marquee.items") as string[]).map((label) => ({
            label,
            icon: "horse" as const,
          }))}
          compact
        />
      </div>

      <section
        id="gallery"
        aria-labelledby="jumping-gallery"
        className="mx-auto mt-16 scroll-mt-24 max-w-6xl px-4 sm:px-6 lg:mt-24 lg:px-8"
      >
        <Reveal>
          <h2
            id="jumping-gallery"
            className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
          >
            {t("gallery.heading")}
          </h2>
          <p className="mt-3 max-w-xl text-base text-muted-foreground">
            {t("gallery.intro", { count: photos.length })}
          </p>
        </Reveal>
        <div className="mt-10">
          <JumpingGallery
            photos={photos}
            labels={{
              open: photos.map((photo) =>
                t("gallery.open", { alt: photo.alt }),
              ),
              title: t("gallery.title"),
              close: t("gallery.close"),
              previous: t("gallery.previous"),
              next: t("gallery.next"),
              position: photos.map((_, i) =>
                t("gallery.position", { current: i + 1, total: photos.length }),
              ),
            }}
          />
        </div>
      </section>

      <ContactCta
        heading={tCta("heading")}
        text={tCta("text")}
        cta={tCta("cta")}
      />
    </main>
  );
}
