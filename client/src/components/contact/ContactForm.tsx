"use client";

import { CheckIcon, CircleCheckIcon, InfoIcon } from "lucide-react";
import {
  AsYouType,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/min";
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { CountryCodePicker } from "@/components/contact/CountryCodePicker";
import {
  BotTrap,
  CaptchaField,
  FIELD,
  FieldError,
  FieldLabel,
  SendFailed,
  SubmitButton,
} from "@/components/shared/FormParts";
import { useStableForm } from "@/components/shared/useStableForm";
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

const INITIAL = {
  fullName: "",
  email: "",
  region: "AE",
  phone: "",
  whatsapp: true,
  concern: "" as Concern | "",
  message: "",
};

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
  const { id, status, errors, clearError, submit, restart, guard } =
    useStableForm("contact", recaptchaSiteKey);
  const [values, setValues] = useState(INITIAL);
  const thanksRef = useRef<HTMLDivElement>(null);

  // "/contact?topic=partnership" (from the About page) opens the form with that subject chosen.
  useEffect(() => {
    const topic = new URLSearchParams(window.location.search).get("topic");
    const concern = CONCERNS.find((key) => key === topic);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the page is built ahead of time, so the address can only be read once it is open in the browser.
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
    clearError(key);
  };

  const errorText = (field: keyof FieldErrors) => {
    const code = errors[field];
    return code ? labels.errors[code] : undefined;
  };

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (await submit(values)) void celebrate();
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
            restart();
          }}
          className="mt-2 inline-flex h-11 cursor-pointer items-center justify-center border border-primary px-6 text-sm font-semibold text-primary keep-light transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          {labels.another}
        </button>
      </div>
    );
  }

  const label = (field: string, text: string, extra?: React.ReactNode) => (
    <FieldLabel htmlFor={`${id}-${field}`} extra={extra}>
      {text}
    </FieldLabel>
  );
  const message = (field: keyof FieldErrors) => (
    <FieldError id={`${id}-${field}-error`} text={errorText(field)} />
  );
  const describe = (field: keyof FieldErrors) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${id}-${field}-error` : undefined,
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5">
      <BotTrap guard={guard} />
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
                clearError("phone");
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

      <CaptchaField guard={guard} missingText={labels.captchaRequired} />

      {status === "failed" && <SendFailed>{labels.sendError}</SendFailed>}

      <SubmitButton sending={status === "sending"}>
        {status === "sending" ? labels.sending : labels.submit}
      </SubmitButton>
    </form>
  );
}
