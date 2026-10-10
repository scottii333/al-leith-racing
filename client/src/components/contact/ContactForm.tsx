"use client";

import {
  ArrowRightIcon,
  CheckIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  InfoIcon,
} from "lucide-react";
import {
  AsYouType,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/min";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { RecaptchaCheckbox } from "./RecaptchaCheckbox";

import { CountryCodePicker } from "@/components/contact/CountryCodePicker";
import { celebrate } from "@/lib/animations/celebrate";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CONCERNS,
  MESSAGE_MAX,
  type Concern,
  type FieldErrors,
} from "@/lib/contact-fields";
import { cn } from "@/lib/utils";

export type ContactFormLabels = {
  required: string;
  fullName: string;
  fullNamePlaceholder: string;
  email: string;
  emailPlaceholder: string;
  mobile: string;
  mobilePlaceholder: string;
  countryCode: string;
  countrySearch: string;
  countryEmpty: string;
  phoneCheck: string;
  phoneCheckInvalid: string;
  whatsapp: string;
  yes: string;
  no: string;
  concern: string;
  concernPlaceholder: string;
  concerns: Record<Concern, string>;
  message: string;
  messagePlaceholder: string;
  counter: string;
  submit: string;
  errors: Record<string, string>;
  successTitle: string;
  successText: string;
  another: string;
  sending: string;
  /** Already includes the email address to write to instead. */
  sendError: string;
  /** Shown when the "I'm not a robot" box was not ticked. */
  captchaRequired: string;
};

const FIELD =
  "w-full border border-navy-700 bg-background px-3 text-base text-foreground transition-colors outline-none placeholder:text-muted-foreground hover:border-navy-950 focus-visible:border-navy-950 focus-visible:ring-[3px] focus-visible:ring-navy-900/20";

const INITIAL = {
  fullName: "",
  email: "",
  region: "AE",
  phone: "",
  whatsapp: true,
  concern: "" as Concern | "",
  message: "",
};

type Status = "idle" | "sending" | "sent" | "failed";

function PhoneCheck({
  phone,
  region,
  locale,
  labels,
}: {
  phone: string;
  region: string;
  locale: string;
  labels: Pick<ContactFormLabels, "phoneCheck" | "phoneCheckInvalid">;
}) {
  if (phone.replace(/\D/g, "").length < 4) return null;
  const parsed = parsePhoneNumberFromString(phone, region as CountryCode);
  if (parsed?.isValid()) {
    return (
      <p
        role="status"
        className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-primary"
      >
        <CircleCheckIcon className="size-4 shrink-0" aria-hidden="true" />
        {labels.phoneCheck}
        <strong dir="ltr" className="font-mono font-semibold">
          {parsed.formatInternational()}
        </strong>
      </p>
    );
  }
  const country =
    new Intl.DisplayNames(locale, { type: "region" }).of(region) ?? region;
  return (
    <p
      role="status"
      className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"
    >
      <InfoIcon className="size-4 shrink-0" aria-hidden="true" />
      {labels.phoneCheckInvalid.replace("{country}", country)}
    </p>
  );
}

export function ContactForm({
  labels,
  recaptchaSiteKey,
}: {
  labels: ContactFormLabels;
  /** Google reCAPTCHA site key; without it the box is not shown. */
  recaptchaSiteKey?: string;
}) {
  const locale = useLocale();
  const id = useId();
  const [values, setValues] = useState(INITIAL);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  // A box real visitors never see; automated senders fill it in and are ignored.
  const [trap, setTrap] = useState("");
  const thanksRef = useRef<HTMLDivElement>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [captchaMissing, setCaptchaMissing] = useState(false);
  const onCaptchaToken = useCallback((token: string | null) => {
    setCaptchaToken(token);
    if (token) setCaptchaMissing(false);
  }, []);

  // "/contact?topic=partnership" (from the About page) opens the form with that subject chosen.
  useEffect(() => {
    const topic = new URLSearchParams(window.location.search).get("topic");
    const concern = CONCERNS.find((key) => key === topic);
    if (concern) setValues((current) => ({ ...current, concern }));
  }, []);

  // After sending, glide all the way up to the top of the Contact Us page, so
  // the visitor starts from the top and sees the thank-you and the confetti
  // (on a phone the shorter thank-you could otherwise end up out of sight).
  useEffect(() => {
    const thanks = thanksRef.current;
    if (status !== "sent" || !thanks) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    thanks.focus({ preventScroll: true });
  }, [status]);

  const set = <K extends keyof typeof INITIAL>(
    key: K,
    value: (typeof INITIAL)[K],
  ) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key as keyof FieldErrors]) {
      setErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  const errorText = (field: keyof FieldErrors) => {
    const code = errors[field];
    return code ? labels.errors[code] : undefined;
  };

  // Checked here for the visitor's convenience, then sent to /api/contact,
  // which checks again and emails the stable.
  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (status === "sending") return;
    // The validation rules load only now, so the page itself stays light.
    const { contactSchema, toFieldErrors } =
      await import("@/lib/contact-schema");
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      const next = toFieldErrors(parsed.error);
      setErrors(next);
      document.getElementById(`${id}-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    if (recaptchaSiteKey && !captchaToken) {
      setCaptchaMissing(true);
      return;
    }
    setStatus("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          website: trap,
          captcha: captchaToken,
        }),
      });
      if (response.ok) {
        setStatus("sent");
        void celebrate();
        return;
      }
      // The server found a mistake the browser didn't: show it on the field.
      const failure = await response.json().catch(() => null);
      if (response.status === 400 && failure?.error === "captcha") {
        setCaptchaMissing(true);
        setCaptchaToken(null);
        setCaptchaReset((n) => n + 1);
        setStatus("idle");
        return;
      }
      if (response.status === 400 && failure?.fields) {
        setErrors(failure.fields as FieldErrors);
        setStatus("idle");
        return;
      }
    } catch {}
    // A tick works once, so ask for a new one before the next try.
    setCaptchaToken(null);
    setCaptchaReset((n) => n + 1);
    setStatus("failed");
  }

  if (status === "sent") {
    return (
      <div
        ref={thanksRef}
        role="status"
        tabIndex={-1}
        className="flex flex-col items-start gap-4 py-6 outline-none"
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-olive-500 text-white">
          <CheckIcon className="size-7" aria-hidden="true" />
        </span>
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-foreground">
          {labels.successTitle}
        </h2>
        <p className="max-w-md text-base text-muted-foreground">
          {labels.successText}
        </p>
        <button
          type="button"
          onClick={() => {
            setValues(INITIAL);
            setErrors({});
            setStatus("idle");
          }}
          className="mt-2 inline-flex h-11 cursor-pointer items-center justify-center border border-primary px-6 text-sm font-semibold text-primary keep-light transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          {labels.another}
        </button>
      </div>
    );
  }

  const label = (field: string, text: string, extra?: React.ReactNode) => (
    <div className="flex items-baseline justify-between gap-3">
      <label
        htmlFor={`${id}-${field}`}
        className="font-serif text-sm font-semibold text-foreground"
      >
        {text}
      </label>
      {extra}
    </div>
  );
  const message = (field: keyof FieldErrors) => {
    const text = errorText(field);
    if (!text) return null;
    return (
      <p
        id={`${id}-${field}-error`}
        role="alert"
        className="mt-1 flex items-center gap-1.5 text-sm text-error font-medium"
      >
        <CircleAlertIcon className="size-4 shrink-0" aria-hidden="true" />
        {text}
      </p>
    );
  };
  const describe = (field: keyof FieldErrors) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${id}-${field}-error` : undefined,
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
      {/* The "bots only" box guards the form only when there is no "I'm not a
          robot" box: with it, a hidden field could be filled by a visitor's
          autofill and silently lose a real message. */}
      {!recaptchaSiteKey && (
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
            value={trap}
            onChange={(e) => setTrap(e.target.value)}
          />
        </div>
      )}
      <p className="font-mono text-xs tracking-wide text-muted-foreground">
        {labels.required}
      </p>

      <div>
        {label("fullName", labels.fullName)}
        <input
          id={`${id}-fullName`}
          name="fullName"
          autoComplete="name"
          maxLength={80}
          value={values.fullName}
          onChange={(e) => set("fullName", e.target.value)}
          placeholder={labels.fullNamePlaceholder}
          className={cn(FIELD, "mt-1.5 h-10")}
          {...describe("fullName")}
        />
        {message("fullName")}
      </div>

      <div>
        {label("email", labels.email)}
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          maxLength={120}
          value={values.email}
          onChange={(e) => set("email", e.target.value)}
          placeholder={labels.emailPlaceholder}
          className={cn(FIELD, "mt-1.5 h-10")}
          dir="ltr"
          {...describe("email")}
        />
        {message("email")}
      </div>

      <div className="grid gap-x-6 gap-y-3.5 sm:grid-cols-[1fr_auto]">
        <div>
          {label("phone", labels.mobile)}
          <div className="mt-1.5 flex gap-2">
            <CountryCodePicker
              locale={locale}
              value={values.region}
              onValueChange={(region) => {
                setValues((current) => ({
                  ...current,
                  region,
                  phone: new AsYouType(region as CountryCode).input(
                    current.phone.replace(/\D/g, ""),
                  ),
                }));
                setErrors((current) => ({ ...current, phone: undefined }));
              }}
              labels={{
                trigger: labels.countryCode,
                search: labels.countrySearch,
                empty: labels.countryEmpty,
              }}
            />
            <input
              id={`${id}-phone`}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              maxLength={20}
              dir="ltr"
              value={values.phone}
              onChange={(e) =>
                set(
                  "phone",
                  new AsYouType(values.region as CountryCode).input(
                    e.target.value,
                  ),
                )
              }
              placeholder={labels.mobilePlaceholder}
              className={cn(FIELD, "h-10 min-w-0 flex-1")}
              {...describe("phone")}
            />
          </div>
          {message("phone")}
          <PhoneCheck
            phone={values.phone}
            region={values.region}
            locale={locale}
            labels={labels}
          />
        </div>

        <div>
          <span
            id={`${id}-whatsapp-label`}
            className="font-serif text-sm font-semibold text-foreground"
          >
            {labels.whatsapp}
          </span>
          <div className="mt-1.5 flex h-10 items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={values.whatsapp}
              aria-labelledby={`${id}-whatsapp-label`}
              onClick={() => set("whatsapp", !values.whatsapp)}
              className="relative h-7 w-12 shrink-0 cursor-pointer border border-navy-700 bg-background transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-navy-900/20 aria-checked:border-navy-800 aria-checked:bg-navy-800"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-0.5 size-5 transition-[inset-inline-start,background-color] duration-300",
                  values.whatsapp
                    ? "start-[1.5rem] bg-primary-foreground"
                    : "start-0.5 bg-primary",
                )}
              />
            </button>
            <span className="text-sm text-foreground">
              {values.whatsapp ? labels.yes : labels.no}
            </span>
          </div>
        </div>
      </div>

      <div>
        {label("concern", labels.concern)}
        <Select<string>
          value={values.concern || null}
          onValueChange={(value) => set("concern", (value ?? "") as Concern)}
        >
          <SelectTrigger
            id={`${id}-concern`}
            className={cn(
              FIELD,
              "mt-1.5 h-10 w-full justify-between px-3 text-base",
            )}
            {...describe("concern")}
          >
            <SelectValue placeholder={labels.concernPlaceholder}>
              {(value: string | null) =>
                value ? (
                  labels.concerns[value as Concern]
                ) : (
                  <span className="text-muted-foreground">
                    {labels.concernPlaceholder}
                  </span>
                )
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="start" className="min-w-[var(--anchor-width)]">
            {CONCERNS.map((concern) => (
              <SelectItem key={concern} value={concern}>
                {labels.concerns[concern]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {message("concern")}
      </div>

      <div>
        {label(
          "message",
          labels.message,
          <span
            dir="ltr"
            className="font-mono text-xs text-muted-foreground tabular-nums"
          >
            {labels.counter
              .replace("{count}", String(values.message.length))
              .replace("{max}", String(MESSAGE_MAX))}
          </span>,
        )}
        <textarea
          id={`${id}-message`}
          name="message"
          rows={3}
          maxLength={MESSAGE_MAX}
          value={values.message}
          onChange={(e) => set("message", e.target.value)}
          placeholder={labels.messagePlaceholder}
          className={cn(FIELD, "mt-1.5 resize-y py-2")}
          {...describe("message")}
        />
        {message("message")}
      </div>

      {recaptchaSiteKey && (
        <div>
          <RecaptchaCheckbox
            siteKey={recaptchaSiteKey}
            locale={locale}
            resetKey={captchaReset}
            onToken={onCaptchaToken}
          />
          {captchaMissing && (
            <p
              role="alert"
              className="mt-1 flex items-center gap-1.5 text-sm font-medium text-error"
            >
              <CircleAlertIcon className="size-4 shrink-0" aria-hidden="true" />
              {labels.captchaRequired}
            </p>
          )}
        </div>
      )}

      {status === "failed" && (
        <p
          role="alert"
          className="border border-destructive/50 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {labels.sendError}
        </p>
      )}

      <div className="mt-1 flex justify-end">
        <button
          type="submit"
          disabled={status === "sending"}
          aria-busy={status === "sending"}
          className="group inline-flex h-11 cursor-pointer items-center gap-4 bg-primary ps-6 pe-1.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-progress disabled:opacity-70"
        >
          {status === "sending" ? labels.sending : labels.submit}
          <span className="flex size-8 items-center justify-center bg-primary-foreground text-primary transition-transform duration-300 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">
            <ArrowRightIcon
              className="size-4 rtl:-scale-x-100"
              aria-hidden="true"
            />
          </span>
        </button>
      </div>
    </form>
  );
}
