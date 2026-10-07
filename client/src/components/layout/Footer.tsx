import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { SOCIAL_LINKS } from "@/lib/contact";
import { SocialIcon } from "@/components/shared/SocialIcons";
import { SiteLink } from "@/components/shared/SiteLink";
import { CookieSettingsButton } from "@/components/layout/CookieSettingsButton";
import { HomeLink } from "@/components/layout/HomeLink";
import { LEGAL_ROUTES } from "@/lib/legal-routes";
import { NAV_ROUTES } from "@/lib/nav-routes";

export async function Footer() {
  const t = await getTranslations();
  const year = new Date().getFullYear();

  const links = NAV_ROUTES.map((route) => ({
    href: `/${route}`,
    label: t(`nav.${route}`),
  }));

  const legalLinks = LEGAL_ROUTES.map((route) => ({
    href: `/${route}`,
    label: t(`legal.${route}`),
  }));

  return (
    <footer className="border-t border-navy-800 bg-navy-900 text-beige-100">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start gap-10 sm:flex-row sm:justify-between">
          <div className="flex flex-col items-start gap-4">
            <HomeLink
              className="flex items-center gap-3 rounded-sm outline-offset-4"
              aria-label={t("header.homeLabel")}
            >
              <span className="flex h-11 w-11 items-center justify-center bg-beige-50 p-1.5">
                <Image
                  src="/leith-logo.png"
                  alt="Al Leith Racing stables crest — horse head emblem in the Libyan flag colours"
                  width={40}
                  height={40}
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="font-serif text-lg font-semibold tracking-tight text-beige-50">
                Al Leith Racing
              </span>
            </HomeLink>
            <p className="max-w-xs text-sm text-navy-200">
              {t("footer.tagline")}
            </p>
            <ul className="flex flex-col items-start gap-2.5">
              {SOCIAL_LINKS.map((social) => (
                <li key={social.key}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-navy-200 outline-offset-4 transition-colors hover:text-beige-50"
                  >
                    <SocialIcon
                      name={social.key}
                      className="h-6 w-6 shrink-0"
                    />
                    {t(`footer.social.${social.key}`)}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label={t("footer.quickLinks")}>
            <span className="font-serif text-sm font-semibold tracking-wide text-beige-50">
              {t("footer.quickLinks")}
            </span>
            <ul className="mt-4 flex flex-col items-start gap-2">
              {links.map((link) => (
                <li key={link.href}>
                  <SiteLink
                    href={link.href}
                    className="text-sm text-navy-200 outline-offset-4 transition-colors hover:text-beige-50"
                  >
                    {link.label}
                  </SiteLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t("footer.legalHeading")}>
            <span className="font-serif text-sm font-semibold tracking-wide text-beige-50">
              {t("footer.legalHeading")}
            </span>
            <ul className="mt-4 flex flex-col items-start gap-2">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <SiteLink
                    href={link.href}
                    className="text-sm text-navy-200 outline-offset-4 transition-colors hover:text-beige-50"
                  >
                    {link.label}
                  </SiteLink>
                </li>
              ))}
              <li>
                <CookieSettingsButton
                  label={t("cookieBanner.settings")}
                  className="cursor-pointer text-sm text-navy-200 outline-offset-4 transition-colors hover:text-beige-50"
                />
              </li>
            </ul>
          </nav>
        </div>

        <p className="mt-10 border-t border-navy-800 pt-6 text-xs text-navy-300">
          © {year} Al Leith Racing. {t("footer.rights")}
        </p>
      </div>
    </footer>
  );
}
