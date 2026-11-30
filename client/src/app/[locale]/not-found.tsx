import { getTranslations } from "next-intl/server";

import { HomeLink } from "@/components/layout/HomeLink";
import { Reveal } from "@/components/shared/Reveal";
import { SiteLink } from "@/components/shared/SiteLink";
import { NAV_ROUTES } from "@/lib/nav-routes";

/** The 404 page: shown for any address that isn't a page, in the visitor's language. */
export default async function NotFound() {
  const t = await getTranslations("notFound");
  const tNav = await getTranslations("nav");

  return (
    <main className="relative flex flex-1 items-center overflow-hidden bg-background pt-28 pb-20 sm:pt-32 lg:pt-36 lg:pb-28">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-4 end-0 font-serif text-[22rem] leading-none font-semibold tracking-tighter text-transparent select-none [-webkit-text-stroke:1.5px_var(--foreground)] opacity-[0.07] sm:text-[30rem] lg:text-[38rem]"
      >
        404
      </span>
      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <p className="font-serif text-lg text-accent italic">
            {t("eyebrow")}
          </p>
          <h1 className="mt-3 max-w-2xl font-serif text-4xl font-semibold min-[360px]:text-5xl tracking-tight text-balance text-foreground sm:text-6xl lg:text-7xl">
            {t("heading")}
          </h1>
          <p className="mt-6 max-w-[50ch] text-lg text-pretty text-muted-foreground">
            {t("text")}
          </p>
          <HomeLink className="keep-light mt-8 inline-flex h-12 items-center justify-center bg-primary px-7 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 dark:bg-beige-50 dark:text-navy-900 dark:hover:bg-beige-200">
            {t("home")}
          </HomeLink>
        </Reveal>

        <Reveal delay={150} className="mt-16 lg:mt-20">
          <nav aria-label={t("pages")}>
            <p className="font-mono text-[11px] tracking-[0.15em] text-accent uppercase">
              {t("pages")}
            </p>
            <ul className="mt-3 grid divide-y divide-foreground/15 border-y border-foreground/15 sm:max-w-xl">
              {NAV_ROUTES.map((route) => (
                <li key={route}>
                  <SiteLink
                    href={`/${route}`}
                    className="group flex items-center justify-between py-4 font-serif text-xl text-foreground transition-colors hover:text-accent"
                  >
                    {tNav(route)}
                    <span
                      aria-hidden="true"
                      className="transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                    >
                      →
                    </span>
                  </SiteLink>
                </li>
              ))}
            </ul>
          </nav>
        </Reveal>
      </div>
    </main>
  );
}
