import {
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/min";
import { z } from "zod";

import {
  CONCERNS,
  MESSAGE_MAX,
  type ContactField,
  type ErrorCode,
  type FieldErrors,
} from "./contact-fields";
import { DIAL_CODES } from "./dial-codes";

export { DIAL_CODES };
export {
  CONCERNS,
  MESSAGE_MAX,
  type Concern,
  type ErrorCode,
  type FieldErrors,
} from "./contact-fields";

// The site's security rules never run text as code, so Zod must not try to.
z.config({ jitless: true });

const REGIONS = DIAL_CODES.map((entry) => entry.region) as [
  string,
  ...string[],
];

/**
 * The rules for each field, checked in the browser and again by /api/contact.
 * Mistakes are short codes that the forms translate.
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

/** The account deletion request: who asks, the account's email, and a note that may stay empty. */
export const accountDeletionSchema = contactFields
  .pick({ fullName: true, email: true })
  .extend({
    message: z.string().trim().max(MESSAGE_MAX, "tooLong").default(""),
  });

/** Every form the site sends to /api/contact, by the `kind` it carries. */
export const FORM_SCHEMAS = {
  contact: contactSchema,
  "account-deletion": accountDeletionSchema,
};
export type FormKind = keyof typeof FORM_SCHEMAS;

export type ContactInput = z.input<typeof contactSchema>;
export type ContactData = z.output<typeof contactSchema>;
export type AccountDeletionData = z.output<typeof accountDeletionSchema>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as ContactField | undefined;
    if (field && !errors[field]) errors[field] = issue.message as ErrorCode;
  }
  return errors;
}
