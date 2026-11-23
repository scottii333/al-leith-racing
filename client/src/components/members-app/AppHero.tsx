import { Mail } from "lucide-react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { routing } from "@/i18n/routing";
import { getPhoneScreens } from "@/lib/phone-screens";
import { absoluteUrl } from "@/lib/structured-data";

import { AppGateLink } from "./AppGateLink";
import { AppThemeToggle } from "./AppThemeToggle";
import { PhoneStage } from "./PhoneStage";
import logo from "../../../public/leith-logo.png";

const navLink =
  "inline-flex min-h-11 items-center rounded-full px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-foreground";

/**
 * The whole app page: one screen with the app's name,
 * the store badges (coming soon), the invitation rule and the 3D phones.
 */
export async function AppHero({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "membersApp" });
  const tTheme = await getTranslations({ locale, namespace: "theme" });
  const screens = await getPhoneScreens(locale);
  const otherLocale = routing.locales.find((l) => l !== locale) ?? "en";

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <header className="px-4 pt-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <AppGateLink
            href={absoluteUrl(`/${locale}`)}
            className="flex min-h-11 items-center gap-2.5 rounded-full pe-3 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-foreground"
          >
            <Image
              src={logo}
              alt=""
              width={40}
              height={40}
              className="size-10 rounded-full bg-beige-50 p-0.5"
            />
            <span className="font-serif text-lg">Al Leith Racing</span>
          </AppGateLink>
          <nav aria-label={t("navLabel")}>
            <ul className="flex items-center gap-0.5">
              <li className="max-[359px]:hidden">
                <AppGateLink
                  href={absoluteUrl(`/${locale}/contact`)}
                  className={`${navLink} text-foreground/75 hover:text-foreground`}
                >
                  {t("contact")}
                </AppGateLink>
              </li>
              <li>
                {/* A relative address, so it works both at the app address (/en) and inside the website (/members-app/en). */}
                <AppGateLink
                  href={otherLocale}
                  hrefLang={otherLocale}
                  lang={otherLocale}
                  className={`${navLink} text-foreground/75 hover:text-foreground`}
                >
                  {t("otherLanguage")}
                </AppGateLink>
              </li>
              <li>
                <AppThemeToggle label={tTheme("toggle")} />
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-6 px-4 pt-6 pb-12 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:gap-8 lg:px-8">
        <div className="order-2 min-w-0 lg:order-1">
          <h1 className="font-serif text-5xl leading-[1.02] font-normal tracking-tight text-balance sm:text-6xl xl:text-7xl">
            {t.rich("heading", {
              em: (chunks) => <em className="text-accent">{chunks}</em>,
            })}
          </h1>
          <p className="mt-6 max-w-[46ch] text-lg text-muted-foreground">
            {t("lede")}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ul className="flex flex-wrap gap-3">
              <li className="flex min-h-13 items-center gap-2.5 rounded-xl bg-foreground py-2 ps-3 pe-4 text-background">
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="size-6 fill-current"
                >
                  <path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.9-.9-3.1-.8c-1.6 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3.1.7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.5 1.3-2.6-.1 0-2.5-.9-2.5-3.8zM14.2 5.8c.6-.8 1.1-1.8 1-2.8-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.7-1 2.7 1 .1 2-.5 2.7-1.3z" />
                </svg>
                <span className="leading-tight">
                  <span className="block text-[0.7rem] opacity-80">
                    {t("stores.appStoreLine")}
                  </span>
                  <span className="block font-semibold">App Store</span>
                </span>
              </li>
              <li className="flex min-h-13 items-center gap-2.5 rounded-xl bg-foreground py-2 ps-3 pe-4 text-background">
                <svg aria-hidden viewBox="0 0 24 24" className="size-6">
                  <path
                    className="fill-navy-300"
                    d="M4 2.8 13.6 12 4 21.2c-.4-.2-.6-.6-.6-1.1V3.9c0-.5.2-.9.6-1.1z"
                  />
                  <path
                    className="fill-olive-300"
                    d="m16.7 8.9-3.1 3.1L4 2.8c.2-.1.5-.1.8.1z"
                  />
                  <path
                    className="fill-red-300"
                    d="m16.7 15.1-11.9 6c-.3.2-.6.2-.8.1l9.6-9.2z"
                  />
                  <path
                    className="fill-beige-300"
                    d="m20.2 10.9-3.5-2-3.1 3.1 3.1 3.1 3.5-2c.8-.5.8-1.7 0-2.2z"
                  />
                </svg>
                <span className="leading-tight">
                  <span className="block text-[0.7rem] opacity-80">
                    {t("stores.playLine")}
                  </span>
                  <span className="block font-semibold">Google Play</span>
                </span>
              </li>
            </ul>
            <p className="text-sm text-muted-foreground">
              {t("stores.comingSoon")}
            </p>
          </div>

          <p className="mt-5 flex items-start gap-2 text-sm text-muted-foreground">
            <Mail aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t("invite")}
          </p>
        </div>

        <div className="order-1 min-w-0 lg:order-2">
          <PhoneStage
            screens={screens}
            labels={{
              label: t("stage.label"),
              choose: t("stage.choose"),
              screens: [
                t("screens.updates"),
                t("screens.races"),
                t("screens.wins"),
              ],
            }}
          />
        </div>
      </main>
    </div>
  );
}
