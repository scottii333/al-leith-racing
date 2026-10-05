import {
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/min";
import { z } from "zod";

import { DIAL_CODES } from "./dial-codes";

export { DIAL_CODES };

/** What a visitor is writing to us about (labels live in messages `contactPage.concerns`). */
export const CONCERNS = [
  "buying",
  "training",
  "visit",
  "partnership",
  "media",
  "other",
] as const;
export type Concern = (typeof CONCERNS)[number];

const REGIONS = DIAL_CODES.map((entry) => entry.region) as [
  string,
  ...string[],
];

export const MESSAGE_MAX = 1000;

/**
 * The rules for the contact form. Checked in the browser for now; the same
 * schema is meant to be re-checked on the server once messages are actually
 * sent. Error messages are short codes that the form translates.
 */
const contactFields = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "required")
    .min(2, "tooShort")
    .max(80, "tooLong"),
  email: z
    .string()
    .trim()
    .min(1, "required")
    .max(120, "tooLong")
    .pipe(z.email("invalid")),
  region: z.enum(REGIONS),
  phone: z.string().trim().min(1, "required").max(25, "tooLong"),
  whatsapp: z.boolean(),
  concern: z.enum(CONCERNS, "required"),
  message: z
    .string()
    .trim()
    .min(1, "required")
    .min(10, "tooShort")
    .max(MESSAGE_MAX, "tooLong"),
});

/**
 * The phone number is checked against the chosen country with libphonenumber-js,
 * so "55 123 4567" is valid for the UAE but a too-short or wrong-length number
 * is refused. The cleaned-up number (E.164, e.g. +971551234567) is added as `e164`.
 */
export const contactSchema = contactFields
  .refine(
    (data) =>
      Boolean(
        parsePhoneNumberFromString(
          data.phone,
          data.region as CountryCode,
        )?.isValid(),
      ),
    {
      path: ["phone"],
      message: "invalid",
      // Check the number even when another field has a mistake, so every problem shows at once.
      when: (payload) =>
        Boolean((payload.value as { phone?: string }).phone) &&
        !payload.issues.some((issue) => issue.path?.[0] === "phone"),
    },
  )
  .transform((data) => ({
    ...data,
    e164:
      parsePhoneNumberFromString(data.phone, data.region as CountryCode)
        ?.number ?? "",
  }));

export type ContactInput = z.input<typeof contactSchema>;
export type ContactData = z.output<typeof contactSchema>;
export type ErrorCode = "required" | "invalid" | "tooShort" | "tooLong";
export type FieldErrors = Partial<Record<keyof ContactInput, ErrorCode>>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof ContactInput | undefined;
    if (field && !errors[field]) errors[field] = issue.message as ErrorCode;
  }
  return errors;
}
