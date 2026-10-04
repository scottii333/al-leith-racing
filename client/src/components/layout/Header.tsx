import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";

import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { SiteHeaderShell } from "@/components/layout/SiteHeaderShell";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

export async function Header() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations();

  return (
    <SiteHeaderShell>
      <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-sm outline-offset-4"
          aria-label={t("header.homeLabel")}
        >
          <Image
            src="/leith-logo.png"
            alt="Al Leith Racing stables crest — horse head emblem in the Libyan flag colours"
            width={44}
            height={44}
            priority
            className="h-9 w-9 object-contain lg:h-11 lg:w-11"
          />
          <span className="font-serif text-lg font-semibold tracking-tight text-foreground">
            Al Leith Racing
          </span>
        </Link>

        <div className="flex items-center gap-1">
          <LanguageSwitcher locale={locale} label={t("language.label")} />
          <ThemeToggle
            labels={{
              toggle: t("theme.toggle"),
              light: t("theme.light"),
              dark: t("theme.dark"),
            }}
          />
        </div>
      </div>
    </SiteHeaderShell>
  );
}
