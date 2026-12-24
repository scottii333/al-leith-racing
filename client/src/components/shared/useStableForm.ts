"use client";

import { useCallback, useId, useState } from "react";

import type { FieldErrors } from "@/lib/contact-fields";
import type { FormKind } from "@/lib/contact-schema";

export type FormStatus = "idle" | "sending" | "sent" | "failed";

/**
 * Everything a form that emails the stable needs besides its own fields: the
 * checks, sending to /api/contact (which checks again), what went wrong, and
 * the guards against automated senders. Used by the Contact and the account
 * deletion forms.
 */
export function useStableForm(kind: FormKind, recaptchaSiteKey?: string) {
  const id = useId();
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errors, setErrors] = useState<FieldErrors>({});
  // A box real visitors never see; automated senders fill it in and are ignored.
  const [trap, setTrap] = useState("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [captchaMissing, setCaptchaMissing] = useState(false);
  const onCaptchaToken = useCallback((token: string | null) => {
    setCaptchaToken(token);
    if (token) setCaptchaMissing(false);
  }, []);

  const clearError = (field: keyof FieldErrors) =>
    setErrors((current) =>
      current[field] ? { ...current, [field]: undefined } : current,
    );

  /** True once the message is on its way. A field's box must have the id `${id}-<field>`. */
  async function submit(values: Record<string, unknown>) {
    if (status === "sending") return false;
    // The validation rules load only now, so the page itself stays light.
    const { FORM_SCHEMAS, toFieldErrors } =
      await import("@/lib/contact-schema");
    const parsed = FORM_SCHEMAS[kind].safeParse(values);
    if (!parsed.success) {
      const next = toFieldErrors(parsed.error);
      setErrors(next);
      document.getElementById(`${id}-${Object.keys(next)[0]}`)?.focus();
      return false;
    }
    if (recaptchaSiteKey && !captchaToken) {
      setCaptchaMissing(true);
      return false;
    }
    setStatus("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          kind,
          website: trap,
          captcha: captchaToken,
        }),
      });
      if (response.ok) {
        setStatus("sent");
        return true;
      }
      // The server found a mistake the browser didn't: show it on the field.
      const failure = await response.json().catch(() => null);
      if (response.status === 400 && failure?.error === "captcha") {
        setCaptchaMissing(true);
        setCaptchaToken(null);
        setCaptchaReset((n) => n + 1);
        setStatus("idle");
        return false;
      }
      if (response.status === 400 && failure?.fields) {
        setErrors(failure.fields as FieldErrors);
        setStatus("idle");
        return false;
      }
    } catch {}
    // A tick works once, so ask for a new one before the next try.
    setCaptchaToken(null);
    setCaptchaReset((n) => n + 1);
    setStatus("failed");
    return false;
  }

  /** Back to an empty form, for another message. */
  const restart = () => {
    setErrors({});
    setStatus("idle");
  };

  return {
    id,
    status,
    errors,
    clearError,
    submit,
    restart,
    guard: {
      siteKey: recaptchaSiteKey,
      trap,
      setTrap,
      resetKey: captchaReset,
      onToken: onCaptchaToken,
      missing: captchaMissing,
    },
  };
}

export type FormGuard = ReturnType<typeof useStableForm>["guard"];
