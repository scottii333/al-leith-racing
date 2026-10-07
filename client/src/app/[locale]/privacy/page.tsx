import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { EmptySection } from "@/components/shared/EmptySection";
import { localeAlternates } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });
  return {
    title: t("privacy"),
    alternates: localeAlternates(locale, "/privacy"),
    // Still empty: don't let search engines list it until it has real text.
    robots: { index: false, follow: true },
  };
}

export default function PrivacyPage() {
  return <EmptySection />;
}
