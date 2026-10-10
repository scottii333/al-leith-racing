/**
 * The email the stable receives for each Contact form message: a clean HTML
 * version (brand colours, the visitor's details at a glance, one-tap reply
 * buttons) and a plain-text copy for email apps that don't show HTML.
 *
 * Everything the visitor typed is escaped before it goes into the HTML, so a
 * message can never add links, images or layout of its own.
 */

import { parsePhoneNumberFromString } from "libphonenumber-js/min";

export type EnquiryDetails = {
  fullName: string;
  email: string;
  /** The number as typed, and in international form when it could be read. */
  phone: string;
  e164?: string;
  whatsapp: boolean;
  /** The concern in words, e.g. "Partnership or sponsorship". */
  concern: string;
  message: string;
};

/** The name the inline logo is attached under (see `inlineLogo`). */
export const LOGO_CONTENT_ID = "alr-logo";

// The site's "old money" palette (the same values as the tokens in globals.css):
// navy, old-money white (warm off-white, never stark white) and burgundy red.
const NAVY_900 = "#0b1830";
const NAVY_700 = "#1d3456";
const BURGUNDY = "#751a17";
const PAGE = "#f8f2e6"; // beige-100
const CARD = "#fdfbf6"; // beige-50, the site's page colour
const NOTE = "#f8f2e6"; // the message box
const INK = "#0b1830";
const MUTED = "#5b6475";
const LINE = "#e7dfcf";
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const escape = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** One line only, so nothing typed can slip extra header lines into the subject. */
const oneLine = (text: string) => text.replace(/[\r\n]+/g, " ").trim();

function receivedAt(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Dubai",
    timeZoneName: "short",
  }).format(date);
}

function button(href: string, label: string, filled: boolean) {
  const colours = filled
    ? `background:${NAVY_700};color:${CARD};border:1px solid ${NAVY_700};`
    : `background:${CARD};color:${NAVY_700};border:1px solid ${NAVY_700};`;
  return `<a href="${escape(href)}" style="display:inline-block;${colours}font-family:${SANS};font-size:14px;font-weight:600;line-height:20px;text-decoration:none;padding:11px 20px;margin:0 8px 8px 0;">${escape(label)}</a>`;
}

function row(label: string, value: string) {
  return `<tr>
    <td style="padding:12px 0;border-bottom:1px solid ${LINE};font-family:${SANS};font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:${MUTED};width:110px;vertical-align:top;">${label}</td>
    <td style="padding:12px 0;border-bottom:1px solid ${LINE};font-family:${SANS};font-size:15px;line-height:22px;color:${INK};vertical-align:top;">${value}</td>
  </tr>`;
}

export function buildEnquiryEmail(
  details: EnquiryDetails,
  {
    siteUrl,
    sentAt = new Date(),
    inlineLogo = false,
  }: {
    siteUrl: string;
    sentAt?: Date;
    /** The logo travels inside the email (referenced as `cid:`) so email apps that block remote pictures still show it. */
    inlineLogo?: boolean;
  },
) {
  const name = oneLine(details.fullName);
  const firstName = name.split(" ")[0] ?? name;
  // "+971 55 123 4567" when the number could be read, otherwise as typed.
  const phone =
    (details.e164 &&
      parsePhoneNumberFromString(details.e164)?.formatInternational()) ||
    details.phone;
  const digits = phone.replace(/\D/g, "");
  const when = receivedAt(sentAt);
  const site = new URL(siteUrl);
  const logo = inlineLogo
    ? `cid:${LOGO_CONTENT_ID}`
    : new URL("/leith-logo.png", site).toString();

  const subject = `Website enquiry: ${oneLine(details.concern)} (${name})`;
  const replyHref = `mailto:${details.email}?subject=${encodeURIComponent(
    `Re: ${oneLine(details.concern)} — Al Leith Racing`,
  )}`;

  const actions = [
    button(replyHref, `Reply to ${firstName}`, true),
    details.whatsapp && digits
      ? button(`https://wa.me/${digits}`, "Open WhatsApp", false)
      : "",
    digits ? button(`tel:+${digits}`, "Call", false) : "",
  ].join("");

  const link = (href: string, text: string) =>
    `<a href="${escape(href)}" style="color:${NAVY_700};text-decoration:underline;">${escape(text)}</a>`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escape(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${PAGE};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escape(
    `${name} · ${details.concern} — ${details.message.slice(0, 90)}`,
  )}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${PAGE};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">

    <tr><td style="background:${NAVY_900};padding:20px 28px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="vertical-align:middle;width:44px;"><img src="${escape(logo)}" width="36" height="36" alt="" style="display:block;border:0;background:${CARD};"></td>
        <td style="vertical-align:middle;font-family:${SANS};font-size:12px;font-weight:600;letter-spacing:3px;text-transform:uppercase;color:${PAGE};">Al Leith Racing</td>
      </tr></table>
    </td></tr>
    <tr><td style="background:${BURGUNDY};height:3px;line-height:3px;font-size:0;">&nbsp;</td></tr>

    <tr><td style="background:${CARD};padding:32px 28px 8px;">
      <p style="margin:0 0 10px;font-family:${SERIF};font-style:italic;font-size:15px;color:${BURGUNDY};">New message from the website</p>
      <h1 style="margin:0;font-family:${SERIF};font-size:30px;line-height:36px;font-weight:600;color:${INK};">${escape(name)}</h1>
      <p style="margin:14px 0 0;">
        <span style="display:inline-block;border:1px solid ${BURGUNDY};color:${BURGUNDY};font-family:${SANS};font-size:12px;font-weight:600;padding:5px 10px;">${escape(details.concern)}</span>
      </p>
      <p style="margin:12px 0 0;font-family:${SANS};font-size:13px;color:${MUTED};">Received ${escape(when)}</p>
    </td></tr>

    <tr><td style="background:${CARD};padding:22px 28px 8px;">${actions}</td></tr>

    <tr><td style="background:${CARD};padding:8px 28px 4px;">
      <p style="margin:0 0 4px;font-family:${SANS};font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:${INK};">Message</p>
      <div style="margin:8px 0 0;padding:16px 18px;background:${NOTE};border-left:3px solid ${BURGUNDY};font-family:${SANS};font-size:15px;line-height:24px;color:${INK};white-space:pre-wrap;word-break:break-word;">${escape(details.message)}</div>
    </td></tr>

    <tr><td style="background:${CARD};padding:24px 28px 30px;">
      <p style="margin:0 0 4px;font-family:${SANS};font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:${INK};">Contact details</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${row("Email", link(`mailto:${details.email}`, details.email))}
        ${row("Mobile", digits ? link(`tel:+${digits}`, phone) : escape(phone))}
        ${row("WhatsApp", details.whatsapp ? "Yes — this number is on WhatsApp" : "No")}
        ${row("Concern", escape(details.concern))}
      </table>
    </td></tr>

    <tr><td style="padding:20px 28px 0;font-family:${SANS};font-size:12px;line-height:18px;color:${MUTED};">
      Sent from the contact form on ${link(site.toString(), site.host)}. Replying to this email answers ${escape(firstName)} directly.
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    `NEW WEBSITE ENQUIRY — Al Leith Racing`,
    `Received ${when}`,
    ``,
    `${name}`,
    `Concern: ${details.concern}`,
    ``,
    `MESSAGE`,
    details.message,
    ``,
    `CONTACT DETAILS`,
    `Email: ${details.email}`,
    `Mobile: ${phone}`,
    `On WhatsApp: ${details.whatsapp ? "Yes" : "No"}`,
    ``,
    `Reply to this email to answer ${firstName} directly.`,
  ].join("\n");

  return { subject, html, text };
}
