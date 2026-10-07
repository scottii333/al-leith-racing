import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";

import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { LanguageSwitcherMobile } from "@/components/layout/LanguageSwitcherMobile";
import { MobileNav } from "@/components/layout/MobileNav";
import { NavLinks } from "@/components/layout/NavLinks";
import { SearchTrigger } from "@/components/layout/SearchTrigger";
import { SiteHeaderShell } from "@/components/layout/SiteHeaderShell";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { HomeLink } from "@/components/layout/HomeLink";
import type { Locale } from "@/i18n/routing";
import { SocialIcon } from "@/components/shared/SocialIcons";
import { SOCIAL_LINKS } from "@/lib/contact";
import { NAV_ROUTES } from "@/lib/nav-routes";

export async function Header() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations();

  const links = NAV_ROUTES.map((route) => ({
    href: `/${route}`,
    label: t(`nav.${route}`),
  }));
  const themeLabels = {
    toggle: t("theme.toggle"),
    light: t("theme.light"),
    dark: t("theme.dark"),
  };

  return (
    <SiteHeaderShell>
      <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <HomeLink
          className="flex shrink-0 items-center gap-3 rounded-sm outline-offset-4"
          aria-label={t("header.homeLabel")}
        >
          <span className="flex size-9 items-center justify-center transition-colors lg:size-11 dark:bg-beige-50 dark:p-1">
            <Image
              src="/leith-logo.png"
              alt="Al Leith Racing stables crest — horse head emblem in the Libyan flag colours"
              width={44}
              height={44}
              loading="eager"
              className="h-full w-full object-contain"
            />
          </span>
          {/* On the smallest phones (under 360px) only the crest shows, so search and
              the light/dark switch fit beside the menu button. The link keeps its
              name for screen readers (aria-label). */}
          <span className="hidden font-serif text-lg font-semibold tracking-tight text-foreground min-[360px]:inline">
            Al Leith Racing
          </span>
        </HomeLink>

        <nav aria-label={t("header.mainNav")} className="hidden lg:block">
          <NavLinks
            links={links}
            className="flex items-center gap-4 xl:gap-7"
          />
        </nav>

        <div className="flex items-center gap-1">
          <SearchTrigger pages={links} />
          <div className="hidden lg:block">
            <LanguageSwitcher locale={locale} label={t("language.label")} />
          </div>
          <ThemeToggle labels={themeLabels} />
          <MobileNav
            links={links}
            labels={{
              menu: t("header.menu"),
              closeMenu: t("header.closeMenu"),
            }}
            socials={
              <div>
                <p className="font-mono text-[11px] tracking-[0.15em] text-accent uppercase">
                  {t("footer.social.heading")}
                </p>
                <ul className="mt-3 flex flex-wrap gap-2.5">
                  {SOCIAL_LINKS.map((social) => (
                    <li key={social.key}>
                      <a
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-2 border border-accent/40 px-3 text-sm font-medium text-foreground/80 transition-colors hover:border-accent hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <SocialIcon
                          name={social.key}
                          className="size-5 shrink-0"
                        />
                        {t(`footer.social.${social.key}`)}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            }
            languageSwitcher={
              <LanguageSwitcherMobile
                locale={locale}
                label={t("language.label")}
              />
            }
          />
        </div>
      </div>
    </SiteHeaderShell>
  );
}
