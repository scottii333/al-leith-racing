"use client";

import { CookieIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { SiteLink } from "@/components/shared/SiteLink";
import {
  OPEN_COOKIE_SETTINGS,
  readConsent,
  saveConsent,
} from "@/lib/cookie-consent";
import { cn } from "@/lib/utils";

/** First visit: wait for the starting gate to finish before asking. */
const FIRST_ASK_DELAY = 2200;

const buttonBase =
  "inline-flex h-11 cursor-pointer items-center justify-center px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * The cookie banner: a small card in the corner, in the site's old-money
 * style. Accept all, essential only, or choose. The choice is remembered and
 * can be changed any time from the footer's "Cookie settings".
 */
export function CookieBanner() {
  const t = useTranslations("cookieBanner");
  const id = useId();
  const [open, setOpen] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [reopened, setReopened] = useState(false);
  const card = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setChoosing(false);
    setReopened(false);
  }, []);

  useEffect(() => {
    let timer: number | undefined;
    if (!readConsent()) {
      timer = window.setTimeout(() => setOpen(true), FIRST_ASK_DELAY);
    }
    const reopen = () => {
      setAnalytics(readConsent()?.analytics ?? false);
      setChoosing(true);
      setReopened(true);
      setOpen(true);
      requestAnimationFrame(() => card.current?.focus());
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS, reopen);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(OPEN_COOKIE_SETTINGS, reopen);
    };
  }, []);

  // Escape closes it only when it was reopened to review — never skips the first question.
  useEffect(() => {
    if (!open || !reopened) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, reopened, close]);

  const choose = (value: boolean) => {
    setAnalytics(value);
    saveConsent({ analytics: value });
    close();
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

        {choosing && (
          <ul className="mt-4 divide-y divide-accent/20 border-y border-accent/20">
            <li className="flex items-start justify-between gap-4 py-3">
              <div>
                <p className="text-sm font-semibold">{t("essential.title")}</p>
                <p className="mt-0.5 text-xs text-navy-700">
                  {t("essential.text")}
                </p>
              </div>
              <span className="mt-0.5 shrink-0 font-mono text-[11px] tracking-[0.12em] text-accent uppercase">
                {t("essential.always")}
              </span>
            </li>
            <li className="flex items-start justify-between gap-4 py-3">
              <div>
                <label
                  htmlFor={`${id}-analytics`}
                  className="text-sm font-semibold"
                >
                  {t("analytics.title")}
                </label>
                <p className="mt-0.5 text-xs text-navy-700">
                  {t("analytics.text")}
                </p>
              </div>
              <button
                id={`${id}-analytics`}
                type="button"
                role="switch"
                aria-checked={analytics}
                onClick={() => setAnalytics((value) => !value)}
                className={cn(
                  "relative mt-0.5 h-7 w-12 shrink-0 cursor-pointer rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  analytics
                    ? "border-primary bg-primary"
                    : "border-navy-300 bg-navy-200",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-0.5 size-5.5 rounded-full bg-beige-50 shadow transition-[inset-inline-start] duration-200",
                    analytics ? "start-[1.5rem]" : "start-0.5",
                  )}
                />
                <span className="sr-only">
                  {analytics ? t("on") : t("off")}
                </span>
              </button>
            </li>
          </ul>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          {choosing ? (
            <>
              <button
                type="button"
                onClick={() => choose(analytics)}
                className={cn(
                  buttonBase,
                  "bg-primary text-primary-foreground hover:bg-primary/90",
                )}
              >
                {t("save")}
              </button>
              <button
                type="button"
                onClick={() => choose(true)}
                className={cn(
                  buttonBase,
                  "border border-primary text-primary hover:bg-primary hover:text-primary-foreground",
                )}
              >
                {t("accept")}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => choose(true)}
                className={cn(
                  buttonBase,
                  "bg-primary text-primary-foreground hover:bg-primary/90",
                )}
              >
                {t("accept")}
              </button>
              <button
                type="button"
                onClick={() => choose(false)}
                className={cn(
                  buttonBase,
                  "border border-primary text-primary hover:bg-primary hover:text-primary-foreground",
                )}
              >
                {t("essentialOnly")}
              </button>
              <button
                type="button"
                onClick={() => setChoosing(true)}
                className={cn(
                  buttonBase,
                  "px-2 text-navy-700 underline underline-offset-4 hover:text-accent",
                )}
              >
                {t("customize")}
              </button>
            </>
          )}
          {reopened && (
            <button
              type="button"
              onClick={close}
              className={cn(
                buttonBase,
                "px-2 text-navy-700 underline underline-offset-4 hover:text-accent",
              )}
            >
              {t("close")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
