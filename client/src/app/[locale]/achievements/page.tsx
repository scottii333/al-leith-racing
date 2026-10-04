import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { EmptySection } from "@/components/shared/EmptySection";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return { title: t("achievements") };
}

export default function AchievementsPage() {
  return <EmptySection />;
}
