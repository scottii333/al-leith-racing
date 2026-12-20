import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ContactCta } from "@/components/shared/ContactCta";
import { pageMetadata } from "@/lib/seo";
import {
  absoluteUrl,
  getOrganizationNode,
  ORGANIZATION_ID,
} from "@/lib/structured-data";

import {
  LegalDocument,
  type LegalSection,
  type LegalTable,
} from "./LegalDocument";
import { localePath } from "@/lib/locale-path";

export type LegalKind = "terms" | "privacy" | "cookies";

/** Title, description and language links for a legal page. */
export async function legalMetadata(
  kind: LegalKind,
  locale: string,
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: `legalDocs.${kind}` });
  return pageMetadata({
    locale,
    path: `/${kind}`,
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

/** The whole legal page, written from the words in the translation files. */
export async function LegalPage({
  kind,
  locale,
}: {
  kind: LegalKind;
  locale: string;
}) {
  const t = await getTranslations({ locale, namespace: "legalDocs" });
  const tPage = await getTranslations({
    locale,
    namespace: `legalDocs.${kind}`,
  });
  const tCta = await getTranslations({ locale, namespace: "contactCta" });

  const sections = tPage.raw("sections") as LegalSection[];
  const table =
    kind === "cookies"
      ? (tPage.raw("table") as {
          heading: string;
          name: string;
          type: string;
          purpose: string;
          duration: string;
          rows: LegalTable["rows"];
        })
      : undefined;

  const pageUrl = absoluteUrl(`/${locale}/${kind}`);
  const organization = await getOrganizationNode(locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: tPage("metaTitle"),
        url: pageUrl,
        description: tPage("metaDescription"),
        inLanguage: locale,
        dateModified: tPage.has("modified") ? tPage("modified") : "2026-10-07",
        publisher: { "@id": ORGANIZATION_ID },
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
            name: tPage("heading"),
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
      <LegalDocument
        heading={tPage("heading")}
        updated={tPage.has("updated") ? tPage("updated") : t("updated")}
        intro={tPage("intro")}
        contents={t("onThisPage")}
        sections={sections}
        table={
          table && {
            heading: table.heading,
            columns: {
              name: table.name,
              type: table.type,
              purpose: table.purpose,
              duration: table.duration,
            },
            rows: table.rows,
          }
        }
        tableAfter="use"
      />
      <ContactCta
        heading={tCta("heading")}
        text={tCta("text")}
        cta={tCta("cta")}
      />
    </main>
  );
}
