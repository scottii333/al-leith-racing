"use client";

import { openCookieNotice } from "@/lib/cookie-consent";

/** The footer's "Cookie notice": shows the cookie notice again. */
export function CookieSettingsButton({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <button type="button" onClick={openCookieNotice} className={className}>
      {label}
    </button>
  );
}
