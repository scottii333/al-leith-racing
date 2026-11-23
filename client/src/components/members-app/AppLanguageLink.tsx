"use client";

import { replayStartingGate } from "@/components/layout/StartingGateReveal";

/**
 * The link to the other language. Like the website's language switch, it lets
 * the starting gate play again, so the new language opens behind it.
 */
export function AppLanguageLink({
  locale,
  name,
  className,
}: {
  locale: string;
  name: string;
  className: string;
}) {
  return (
    // A relative link, so it works both at the app address (/en) and inside the website (/members-app/en).
    <a
      href={locale}
      hrefLang={locale}
      lang={locale}
      onClick={(event) => {
        event.preventDefault();
        replayStartingGate();
        window.location.assign(locale);
      }}
      className={className}
    >
      {name}
    </a>
  );
}
