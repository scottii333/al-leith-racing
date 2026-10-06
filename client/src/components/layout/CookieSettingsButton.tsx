"use client";

import { openCookieSettings } from "@/lib/cookie-consent";

/** The footer's "Cookie settings": reopens the cookie banner. */
export function CookieSettingsButton({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <button type="button" onClick={openCookieSettings} className={className}>
      {label}
    </button>
  );
}
