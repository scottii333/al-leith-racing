import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { FACEBOOK_URL, INSTAGRAM_URL, TIKTOK_URL } from "@/lib/contact";
import { SiteLink } from "@/components/shared/SiteLink";
import { CookieSettingsButton } from "@/components/layout/CookieSettingsButton";
import { HomeLink } from "@/components/layout/HomeLink";
import { LEGAL_ROUTES } from "@/lib/legal-routes";
import { NAV_ROUTES } from "@/lib/nav-routes";

function TikTokIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect width="24" height="24" rx="6" fill="#0a0a0a" />
      <rect
        x="0.5"
        y="0.5"
        width="23"
        height="23"
        rx="5.5"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.25"
      />
      <path
        fill="#25f4ee"
        d="M15.4 5.2c.5 1.6 1.5 2.6 3.1 2.8v2.1c-1.1 0-2.1-.3-3.1-.9v5.2a4.8 4.8 0 1 1-4.8-4.8c.3 0 .5 0 .8.1v2.2a2.6 2.6 0 1 0 1.8 2.5V5.2h2.2z"
        transform="translate(-.5 -.5)"
      />
      <path
        fill="#fe2c55"
        d="M15.4 5.2c.5 1.6 1.5 2.6 3.1 2.8v2.1c-1.1 0-2.1-.3-3.1-.9v5.2a4.8 4.8 0 1 1-4.8-4.8c.3 0 .5 0 .8.1v2.2a2.6 2.6 0 1 0 1.8 2.5V5.2h2.2z"
        transform="translate(.5 .5)"
      />
      <path
        fill="#fff"
        d="M15.4 5.2c.5 1.6 1.5 2.6 3.1 2.8v2.1c-1.1 0-2.1-.3-3.1-.9v5.2a4.8 4.8 0 1 1-4.8-4.8c.3 0 .5 0 .8.1v2.2a2.6 2.6 0 1 0 1.8 2.5V5.2h2.2z"
      />
    </svg>
  );
}

function FacebookIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <rect width="24" height="24" rx="6" fill="#1877f2" />
      <path
        fill="#fff"
        d="M13.4 20.5v-7h2.4l.4-2.8h-2.8V9c0-.8.3-1.4 1.4-1.4h1.5V5.2c-.3 0-1.1-.1-2.1-.1-2.2 0-3.7 1.3-3.7 3.7v2h-2.4v2.8h2.4v7h2.9z"
      />
    </svg>
  );
}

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
            <ul className="flex flex-col items-start gap-2.5">
              {[
                {
                  href: INSTAGRAM_URL,
                  label: t("footer.social.instagram"),
                  icon: <InstagramIcon className="h-6 w-6 shrink-0" />,
                },
                {
                  href: TIKTOK_URL,
                  label: t("footer.social.tiktok"),
                  icon: <TikTokIcon className="h-6 w-6 shrink-0" />,
                },
                {
                  href: FACEBOOK_URL,
                  label: t("footer.social.facebook"),
                  icon: <FacebookIcon className="h-6 w-6 shrink-0" />,
                },
              ].map((social) => (
                <li key={social.href}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-navy-200 outline-offset-4 transition-colors hover:text-beige-50"
                  >
                    {social.icon}
                    {social.label}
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
