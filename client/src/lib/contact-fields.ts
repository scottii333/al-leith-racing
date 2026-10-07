/**
 * The contact form's plain settings — the subjects, the message limit and the
 * error codes. Kept apart from the validation rules (`contact-schema.ts`) so
 * the form can show without loading the validation library; the rules load
 * only when the visitor presses Send.
 */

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

export const MESSAGE_MAX = 1000;

export type ContactField =
  | "fullName"
  | "email"
  | "region"
  | "phone"
  | "whatsapp"
  | "concern"
  | "message";
export type ErrorCode = "required" | "invalid" | "tooShort" | "tooLong";
export type FieldErrors = Partial<Record<ContactField, ErrorCode>>;
