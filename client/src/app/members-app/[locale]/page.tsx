import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AppHero } from "@/components/members-app/AppHero";
import { routing } from "@/i18n/routing";
import { shareTags } from "@/lib/seo";
import {
  absoluteUrl,
  getOrganizationNode,
  membersAppJsonLd,
} from "@/lib/structured-data";

/** Rebuilt once a day, so the Races phone drops a race day after it is run (same as the Calendar). */
export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "membersApp.metadata" });
  const title = t("title");
  const description = t("description");
  const share = shareTags(locale, { title, description, url: `/${locale}` });
  // The share picture belongs to the website, so it is linked by its full website address.
  const picture = (kind: string) => absoluteUrl(`/${locale}/${kind}`);

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: `/${locale}`,
      languages: {
        ...Object.fromEntries(routing.locales.map((l) => [l, `/${l}`])),
        "x-default": `/${routing.defaultLocale}`,
      },
    },
    openGraph: {
      ...share.openGraph,
      images: [{ url: picture("opengraph-image"), width: 1200, height: 630 }],
    },
    twitter: {
      ...share.twitter,
      images: [{ url: picture("twitter-image"), width: 1200, height: 630 }],
    },
  };
}

export default async function MembersAppPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "membersApp.metadata" });
  const jsonLd = membersAppJsonLd({
    locale,
    description: t("description"),
    organization: await getOrganizationNode(locale),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <AppHero locale={locale} />
    </>
  );
}
