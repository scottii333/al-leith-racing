"use client";

import { replayStartingGate } from "@/components/layout/StartingGateReveal";
import { getPathname, usePathname } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
};

/**
 * The mobile-menu version of the language switch: both languages shown side
 * by side as two pills, the current one filled in navy. (The header's own
 * button — one pill naming the *other* language — covers desktop; see
 * LanguageSwitcher.tsx.) Picking the other pill is a full page load, with the
 * starting-gate screen told to play again.
 */
export function LanguageSwitcherMobile({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  const pathname = usePathname();

  return (
    <div>
      <p className="mb-2 text-xs font-medium text-muted-foreground">{label}</p>
      <div role="radiogroup" aria-label={label} className="flex gap-2">
        {locales.map((value) => {
          const active = value === locale;
          const href = getPathname({ href: pathname, locale: value });
          return (
            <a
              key={value}
              href={href}
              hrefLang={value}
              lang={value}
              role="radio"
              aria-checked={active}
              onClick={(event) => {
                if (active) return;
                event.preventDefault();
                replayStartingGate();
                window.location.assign(href);
              }}
              className={cn(
                "flex-1 cursor-pointer border px-4 py-2.5 text-center text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-primary/30 text-foreground/80 hover:border-primary hover:text-primary",
              )}
            >
              {LOCALE_NAMES[value]}
            </a>
          );
        })}
      </div>
    </div>
  );
}
