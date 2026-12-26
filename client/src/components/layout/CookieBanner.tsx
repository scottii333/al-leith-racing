"use client";

import { CookieIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

import { SiteLink } from "@/components/shared/SiteLink";
import {
  noticeWasClosed,
  OPEN_COOKIE_NOTICE,
  saveNoticeClosed,
} from "@/lib/cookie-consent";

/** First visit: wait for the starting gate to finish before showing it. */
const FIRST_SHOW_DELAY = 2200;

/**
 * The cookie notice: a small card in the corner, in the site's old-money style.
 * The site has no optional cookies, so there is nothing to choose: OK closes it and the footer's "Cookie notice" shows it again.
 */
export function CookieBanner() {
  const t = useTranslations("cookieBanner");
  const id = useId();
  const [open, setOpen] = useState(false);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer: number | undefined;
    if (!noticeWasClosed()) {
      timer = window.setTimeout(() => setOpen(true), FIRST_SHOW_DELAY);
    }
    const reopen = () => {
      setOpen(true);
      requestAnimationFrame(() => card.current?.focus());
    };
    window.addEventListener(OPEN_COOKIE_NOTICE, reopen);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(OPEN_COOKIE_NOTICE, reopen);
    };
  }, []);

  const close = () => {
    saveNoticeClosed();
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div
      ref={card}
      role="dialog"
      aria-modal="false"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      tabIndex={-1}
      // Only while focus is inside, so Escape used elsewhere on the page never dismisses it unread.
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
      data-cookie-banner
      className="keep-light fixed start-4 bottom-4 z-[60] w-[calc(100%-2rem)] border border-accent/50 bg-beige-50 p-5 text-navy-900 shadow-2xl outline-none before:pointer-events-none before:absolute before:inset-1.5 before:border before:border-accent/20 sm:w-[26rem] sm:p-6 motion-safe:animate-[cookie-in_500ms_cubic-bezier(0.22,1,0.36,1)_both]"
    >
      <div className="relative">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center bg-primary text-primary-foreground">
            <CookieIcon className="size-5" aria-hidden="true" />
          </span>
          <h2
            id={`${id}-title`}
            className="font-serif text-xl font-semibold tracking-tight"
          >
            {t("title")}
          </h2>
        </div>
        <p id={`${id}-text`} className="mt-3 text-sm text-pretty text-navy-700">
          {t("text")}{" "}
          <SiteLink
            href="/cookies"
            className="font-semibold text-accent underline underline-offset-4 hover:no-underline"
          >
            {t("policy")}
          </SiteLink>
        </p>

        <button
          type="button"
          onClick={close}
          className="mt-5 inline-flex h-11 min-w-28 cursor-pointer items-center justify-center bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {t("ok")}
        </button>
      </div>
    </div>
  );
}
