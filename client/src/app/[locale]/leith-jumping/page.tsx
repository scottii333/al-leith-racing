import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { JumpingGallery } from "@/components/leith-jumping/JumpingGallery";
import { ContactCta } from "@/components/shared/ContactCta";
import { Reveal } from "@/components/shared/Reveal";
import { JUMPING_PHOTOS } from "@/lib/leith-jumping";
import { localeAlternates } from "@/lib/seo";
import {
  absoluteUrl,
  getOrganizationNode,
  organizationId,
} from "@/lib/structured-data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "leithJumpingPage" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localeAlternates(locale, "/leith-jumping"),
  };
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
  const [hero] = photos;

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
        publisher: { "@id": organizationId(locale) },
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
            item: absoluteUrl(`/${locale}`),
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
    <main className="flex-1 bg-background pb-20 lg:pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <section className="relative isolate flex min-h-[78svh] items-end overflow-hidden bg-navy-950 text-beige-50">
        <Image
          src={hero.image}
          alt={hero.alt}
          fill
          sizes="100vw"
          placeholder="blur"
          fetchPriority="high"
          loading="eager"
          className="-z-20 object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-36 bg-linear-to-b from-beige-50/85 via-beige-50/35 to-transparent dark:from-navy-900/85 dark:via-navy-900/35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-linear-to-t from-navy-950/90 via-navy-950/35 to-transparent"
        />
        <div className="mx-auto w-full max-w-6xl px-4 pt-40 pb-14 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20">
          <p className="font-serif text-lg text-red-200 italic">
            {t("eyebrow")}
          </p>
          <h1 className="mt-3 font-serif text-5xl leading-[0.98] font-semibold tracking-tight text-balance sm:text-6xl lg:text-8xl">
            {t("heading")}
          </h1>
          <p className="mt-6 max-w-[48ch] text-lg text-pretty text-beige-100/85">
            {t("lead")}
          </p>
        </div>
      </section>

      <section
        aria-labelledby="jumping-gallery"
        className="mx-auto mt-16 max-w-6xl px-4 sm:px-6 lg:mt-24 lg:px-8"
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
