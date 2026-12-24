"use client";

import { ArrowRightIcon, CircleAlertIcon } from "lucide-react";
import { useLocale } from "next-intl";

import { RecaptchaCheckbox } from "./RecaptchaCheckbox";
import type { FormGuard } from "./useStableForm";

/** The look of a text box in a form that emails the stable. */
export const FIELD =
  "w-full border border-navy-700 bg-background px-3 text-base text-foreground transition-colors outline-none placeholder:text-muted-foreground hover:border-navy-950 focus-visible:border-navy-950 focus-visible:ring-[3px] focus-visible:ring-navy-900/20";

export function FieldLabel({
  htmlFor,
  extra,
  children,
}: {
  htmlFor: string;
  /** Shown at the other end of the line, such as a letter count. */
  extra?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <label
        htmlFor={htmlFor}
        className="font-serif text-sm font-semibold text-foreground"
      >
        {children}
      </label>
      {extra}
    </div>
  );
}

/** What is wrong with a field, in bright red under it; nothing when it is fine. */
export function FieldError({ id, text }: { id?: string; text?: string }) {
  if (!text) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1 flex items-center gap-1.5 text-sm font-medium text-error"
    >
      <CircleAlertIcon className="size-4 shrink-0" aria-hidden="true" />
      {text}
    </p>
  );
}

/**
 * The "bots only" box, there only when the "I'm not a robot" box is not: with
 * both, a visitor's autofill could fill it and silently lose a real message.
 */
export function BotTrap({ guard }: { guard: FormGuard }) {
  if (guard.siteKey) return null;
  return (
    <div
      aria-hidden="true"
      className="absolute -start-[9999px] size-px overflow-hidden"
    >
      <input
        type="text"
        name="alr_hp_field"
        tabIndex={-1}
        autoComplete="off"
        data-1p-ignore=""
        data-lpignore="true"
        data-bwignore="true"
        data-form-type="other"
        value={guard.trap}
        onChange={(e) => guard.setTrap(e.target.value)}
      />
    </div>
  );
}

/** Google's "I'm not a robot" box, when the site has a key for it. */
export function CaptchaField({
  guard,
  missingText,
}: {
  guard: FormGuard;
  missingText: string;
}) {
  const locale = useLocale();
  if (!guard.siteKey) return null;
  return (
    <div>
      <RecaptchaCheckbox
        siteKey={guard.siteKey}
        locale={locale}
        resetKey={guard.resetKey}
        onToken={guard.onToken}
      />
      <FieldError text={guard.missing ? missingText : undefined} />
    </div>
  );
}

/** The note shown when nothing could be sent. */
export function SendFailed({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="border border-destructive/50 bg-destructive/5 px-3 py-2 text-sm text-destructive"
    >
      {children}
    </p>
  );
}

export function SubmitButton({
  sending,
  children,
}: {
  sending: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-1 flex justify-end">
      <button
        type="submit"
        disabled={sending}
        aria-busy={sending}
        className="group inline-flex h-11 cursor-pointer items-center gap-4 bg-primary ps-6 pe-1.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-progress disabled:opacity-70"
      >
        {children}
        <span className="flex size-8 items-center justify-center bg-primary-foreground text-primary transition-transform duration-300 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">
          <ArrowRightIcon
            className="size-4 rtl:-scale-x-100"
            aria-hidden="true"
          />
        </span>
      </button>
    </div>
  );
}
