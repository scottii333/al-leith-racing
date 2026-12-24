"use client";

import { CheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import {
  BotTrap,
  CaptchaField,
  FIELD,
  FieldError,
  FieldLabel,
  SendFailed,
  SubmitButton,
} from "@/components/shared/FormParts";
import { SiteLink } from "@/components/shared/SiteLink";
import { useStableForm } from "@/components/shared/useStableForm";
import { INQUIRY_EMAIL } from "@/lib/contact";
import { MESSAGE_MAX } from "@/lib/contact-fields";
import { cn } from "@/lib/utils";

const INITIAL = { fullName: "", email: "", message: "" };
type Field = keyof typeof INITIAL;

/**
 * Asks the stable to delete an account, for people who cannot open the app. It
 * only sends an email: the thank-you is the same whether or not the account
 * exists, because neither this form nor the server looks it up.
 */
export function DeleteAccountForm({
  recaptchaSiteKey,
}: {
  /** Google reCAPTCHA site key; without it the box is not shown. */
  recaptchaSiteKey?: string;
}) {
  const t = useTranslations("deleteAccountPage.form");
  const tContact = useTranslations("contactPage");
  const { id, status, errors, clearError, submit, guard } = useStableForm(
    "account-deletion",
    recaptchaSiteKey,
  );
  const [values, setValues] = useState(INITIAL);
  const sentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === "sent") sentRef.current?.focus();
  }, [status]);

  if (status === "sent") {
    return (
      <div
        ref={sentRef}
        role="status"
        tabIndex={-1}
        className="flex scroll-mt-28 flex-col items-start gap-4 py-4 outline-none"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-olive-500 text-white">
          <CheckIcon className="size-6" aria-hidden="true" />
        </span>
        <h3 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
          {t("successTitle")}
        </h3>
        <p className="text-base text-pretty text-muted-foreground">
          {t("successText")}
        </p>
      </div>
    );
  }

  /** What every box shares; `describedBy` adds a hint to the mistake under it. */
  const box = (field: Field, describedBy?: string) => ({
    id: `${id}-${field}`,
    name: field,
    value: values[field],
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [field]: value }));
      clearError(field);
    },
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby":
      [describedBy, errors[field] && `${id}-${field}-error`]
        .filter(Boolean)
        .join(" ") || undefined,
  });
  const mistake = (field: Field) => {
    const code = errors[field];
    return (
      <FieldError
        id={`${id}-${field}-error`}
        text={code && tContact(`errors.${code}`)}
      />
    );
  };

  return (
    <form
      // Pressed before the page's code has loaded, a form without this would put the name and email in the address bar.
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        void submit(values);
      }}
      noValidate
      className="flex flex-col gap-4"
    >
      <BotTrap guard={guard} />

      <div>
        <FieldLabel htmlFor={`${id}-fullName`}>
          {tContact("form.fullName")}
        </FieldLabel>
        <input
          {...box("fullName")}
          required
          autoComplete="name"
          maxLength={80}
          placeholder={tContact("form.fullNamePlaceholder")}
          className={cn(FIELD, "mt-1.5 h-11")}
        />
        {mistake("fullName")}
      </div>

      <div>
        <FieldLabel htmlFor={`${id}-email`}>{t("email")}</FieldLabel>
        <input
          {...box("email")}
          type="email"
          required
          autoComplete="email"
          maxLength={120}
          dir="ltr"
          placeholder={tContact("form.emailPlaceholder")}
          className={cn(FIELD, "mt-1.5 h-11")}
        />
        {mistake("email")}
      </div>

      <div>
        <FieldLabel htmlFor={`${id}-message`}>{t("note")}</FieldLabel>
        <textarea
          {...box("message", `${id}-message-hint`)}
          rows={3}
          maxLength={MESSAGE_MAX}
          placeholder={t("notePlaceholder")}
          className={cn(FIELD, "mt-1.5 resize-y py-2")}
        />
        <p
          id={`${id}-message-hint`}
          className="mt-1 text-sm text-muted-foreground"
        >
          {t("noteHint")}
        </p>
        {mistake("message")}
      </div>

      <CaptchaField
        guard={guard}
        missingText={tContact("form.captchaRequired")}
      />

      {status === "failed" && (
        <SendFailed>{t("sendError", { email: INQUIRY_EMAIL })}</SendFailed>
      )}

      <p className="text-sm text-pretty text-muted-foreground">
        {t.rich("privacy", {
          link: (text) => (
            <SiteLink
              href="/privacy"
              className="font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-accent"
            >
              {text}
            </SiteLink>
          ),
        })}
      </p>

      <SubmitButton sending={status === "sending"}>
        {status === "sending" ? tContact("form.sending") : t("submit")}
      </SubmitButton>
    </form>
  );
}
