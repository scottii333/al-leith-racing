import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";

import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { MobileNav } from "@/components/layout/MobileNav";
import { NavLinks } from "@/components/layout/NavLinks";
import { SearchTrigger } from "@/components/layout/SearchTrigger";
import { SiteHeaderShell } from "@/components/layout/SiteHeaderShell";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

const NAV_ROUTES = [
  "about",
  "team",
  "achievements",
  "calendar",
  "news",
  "contact",
] as const;

export async function Header() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations();

  const links = NAV_ROUTES.map((route) => ({
    href: `/${route}`,
    label: t(`nav.${route}`),
  }));

  return (
    <SiteHeaderShell>
      <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-3 rounded-sm outline-offset-4"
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

        <nav aria-label={t("header.mainNav")} className="hidden lg:block">
          <NavLinks links={links} className="flex items-center gap-7" />
        </nav>

        <div className="flex items-center gap-1">
          <SearchTrigger
            labels={{
              label: t("search.label"),
              comingSoon: t("common.comingSoon"),
            }}
          />
          <div className="hidden lg:block">
            <LanguageSwitcher locale={locale} label={t("language.label")} />
          </div>
          <ThemeToggle
            labels={{
              toggle: t("theme.toggle"),
              light: t("theme.light"),
              dark: t("theme.dark"),
            }}
          />
          <MobileNav
            links={links}
            labels={{
              menu: t("header.menu"),
              closeMenu: t("header.closeMenu"),
            }}
            languageSwitcher={
              <LanguageSwitcher locale={locale} label={t("language.label")} />
            }
          />
        </div>
      </div>
    </SiteHeaderShell>
  );
}
