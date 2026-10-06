import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { INSTAGRAM_URL } from "@/lib/contact";
import { SiteLink } from "@/components/shared/SiteLink";
import { CookieSettingsButton } from "@/components/layout/CookieSettingsButton";
import { HomeLink } from "@/components/layout/HomeLink";
import { LEGAL_ROUTES } from "@/lib/legal-routes";
import { NAV_ROUTES } from "@/lib/nav-routes";

function InstagramIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <defs>
        <radialGradient id="instagram-gradient" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285aeb" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill="url(#instagram-gradient)" />
      <rect
        x="5.5"
        y="5.5"
        width="13"
        height="13"
        rx="4"
        fill="none"
        stroke="#fff"
        strokeWidth="1.5"
      />
      <circle
        cx="12"
        cy="12"
        r="3.3"
        fill="none"
        stroke="#fff"
        strokeWidth="1.5"
      />
      <circle cx="16.2" cy="7.8" r="0.9" fill="#fff" />
    </svg>
  );
}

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
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-navy-200 outline-offset-4 transition-colors hover:text-beige-50"
            >
              <InstagramIcon className="h-6 w-6 shrink-0" />
              {t("footer.social.instagram")}
            </a>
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
