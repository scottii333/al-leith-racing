"use client";

import { LanguagesIcon } from "lucide-react";

import { replayStartingGate } from "@/components/layout/StartingGateReveal";
import { getPathname, usePathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

const OTHER_LOCALE: Record<Locale, Locale> = { en: "ar", ar: "en" };

const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
};

/**
 * One button that switches to the other language, keeping the current page.
 * It's a full page load (each locale has its own root layout), and the
 * starting-gate screen is told to play again so the switch feels deliberate.
 */
export function LanguageSwitcher({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  const pathname = usePathname();
  const next = OTHER_LOCALE[locale];
  const href = getPathname({ href: pathname, locale: next });

  return (
    <a
      href={href}
      hrefLang={next}
      lang={next}
      title={label}
      onClick={(event) => {
        event.preventDefault();
        replayStartingGate();
        window.location.assign(href);
      }}
      className="inline-flex h-9 cursor-pointer items-center gap-2 px-3 text-sm font-medium text-foreground/80 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <LanguagesIcon className="size-4.5 shrink-0" aria-hidden="true" />
      {LOCALE_NAMES[next]}
    </a>
  );
}
