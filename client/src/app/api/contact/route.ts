import { INQUIRY_EMAIL } from "@/lib/contact";
import {
  buildDeletionEmail,
  buildEnquiryEmail,
  LOGO_CONTENT_ID,
  type EmailOptions,
} from "@/lib/contact-email";
import {
  accountDeletionSchema,
  contactSchema,
  toFieldErrors,
} from "@/lib/contact-schema";
import { SITE_URL } from "@/lib/seo";

/**
 * Receives the Contact form and the account deletion request, and emails them
 * to the stable through Resend. A deletion request is only an email: nothing is
 * looked up or deleted here, so the answer never says whether an account exists.
 *
 * Checked again here on the server — the browser's checks are only for the
 * visitor's convenience. Settings (see docs/contact-page.md):
 * - RESEND_API_KEY      the Resend key (never sent to the browser)
 * - CONTACT_FROM_EMAIL  optional; default `Al Leith Racing <info@al-leithracing.com>`
 *                       (the domain must be verified in Resend)
 * - CONTACT_TO_EMAIL    optional; default info@al-leithracing.com
 * - RECAPTCHA_SECRET_KEY  Google reCAPTCHA (v2 checkbox) secret; when set, every message must carry a ticked box
 * - CONTACT_DRY_RUN=1   accept and log instead of sending, with no flood limit (tests and local work)
 */
export const dynamic = "force-dynamic";

const CONCERN_LABELS: Record<string, string> = {
  buying: "Buying or investing in a horse",
  training: "Training and horse care",
  visit: "Visiting the stables",
  partnership: "Partnership or sponsorship",
  media: "Media and press",
  other: "Something else",
};

// A small guard against floods: a few messages per visitor every ten minutes.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();

function tooMany(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear();
  return hits.length > MAX_PER_WINDOW;
}

/** Asks Google whether the ticked "I'm not a robot" box is genuine. */
async function captchaPassed(secret: string, token: unknown, ip: string) {
  if (typeof token !== "string" || token === "" || token.length > 4096)
    return false;
  const response = await fetch(
    "https://www.google.com/recaptcha/api/siteverify",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret,
        response: token,
        ...(ip === "unknown" ? {} : { remoteip: ip }),
      }),
    },
  ).catch(() => null);
  const result = await response?.json().catch(() => null);
  return result?.success === true;
}

let cachedLogo: string | undefined;

/** The crest as base64 for the email, fetched once from the site itself; null if it can't be. */
async function inlineLogoData(siteUrl: string) {
  if (cachedLogo) return cachedLogo;
  const response = await fetch(new URL("/leith-logo.png", siteUrl), {
    signal: AbortSignal.timeout(3000),
  }).catch(() => null);
  if (!response?.ok) return null;
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length === 0 || bytes.length > 200_000) return null;
  cachedLogo = bytes.toString("base64");
  return cachedLogo;
}

/** One line only, so a visitor can't slip extra email headers into the subject. */
const oneLine = (text: string) => text.replace(/[\r\n]+/g, " ").trim();

const json = (body: Record<string, unknown>, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Checks what a form sent, and says which email it becomes. */
function readForm(input: Record<string, unknown>) {
  if (input.kind === "account-deletion") {
    const parsed = accountDeletionSchema.safeParse(input);
    if (!parsed.success) return { fields: toFieldErrors(parsed.error) };
    const { data } = parsed;
    return {
      data,
      topic: "Account deletion request",
      build: (options: EmailOptions) => buildDeletionEmail(data, options),
    };
  }
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { fields: toFieldErrors(parsed.error) };
  const { data } = parsed;
  const concern = CONCERN_LABELS[data.concern] ?? data.concern;
  return {
    data,
    topic: concern,
    build: (options: EmailOptions) =>
      buildEnquiryEmail({ ...data, concern }, options),
  };
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 20_000) {
    return json({ ok: false, error: "too_large" }, 413);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  const input = (body ?? {}) as Record<string, unknown>;

  // Without the "I'm not a robot" box, a hidden field only automated senders
  // fill in guards the form. It must never answer "success" for a message that
  // was thrown away (a visitor's autofill could have filled it, and the message
  // would vanish silently), so the visitor gets the normal "couldn't send" note.
  // With the box (the live site), the field isn't on the form at all.
  if (
    !process.env.RECAPTCHA_SECRET_KEY &&
    typeof input.website === "string" &&
    input.website.trim() !== ""
  ) {
    console.warn("[contact] the hidden spam field was filled in: nothing sent");
    return json({ ok: false, error: "rejected" }, 400);
  }

  const form = readForm(input);
  if (form.fields) {
    return json({ ok: false, error: "invalid", fields: form.fields }, 400);
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  // (Skipped in dry-run mode, where every test arrives from the same address.)
  if (process.env.CONTACT_DRY_RUN !== "1" && tooMany(ip))
    return json({ ok: false, error: "rate_limited" }, 429);

  // The "I'm not a robot" box: required once its secret is set (never in dry-run, which tests use).
  const captchaSecret = process.env.RECAPTCHA_SECRET_KEY;
  if (
    captchaSecret &&
    process.env.CONTACT_DRY_RUN !== "1" &&
    !(await captchaPassed(captchaSecret, input.captcha, ip))
  ) {
    return json({ ok: false, error: "captcha" }, 400);
  }

  const { data, topic, build } = form;
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (process.env.CONTACT_DRY_RUN === "1") {
      console.info(
        `[contact] dry run: ${topic} from ${oneLine(data.fullName)}`,
      );
      return json({ ok: true });
    }
    console.error(
      "[contact] RESEND_API_KEY is not set: the message was not sent",
    );
    return json({ ok: false, error: "not_configured" }, 503);
  }

  const siteUrl = SITE_URL.toString();

  const send = (email: ReturnType<typeof build>, logo?: string) =>
    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from:
          process.env.CONTACT_FROM_EMAIL ??
          `Al Leith Racing <${INQUIRY_EMAIL}>`,
        to: [process.env.CONTACT_TO_EMAIL ?? INQUIRY_EMAIL],
        reply_to: data.email,
        subject: email.subject,
        html: email.html,
        text: email.text,
        ...(logo && {
          attachments: [
            {
              filename: "leith-logo.png",
              content: logo,
              content_type: "image/png",
              content_id: LOGO_CONTENT_ID,
            },
          ],
        }),
      }),
    }).catch(() => null);

  // The logo goes inside the email, so it still shows where remote pictures
  // are blocked. If it can't be fetched, or Resend refuses that version, the
  // same message is sent once more with the logo as a normal web address.
  const logo = await inlineLogoData(siteUrl);
  let response = logo
    ? await send(build({ siteUrl, inlineLogo: true }), logo)
    : null;
  if (!response?.ok) {
    if (response) {
      console.warn(
        `[contact] Resend refused the email with the logo inside (${response.status}); sending without it`,
      );
    }
    response = await send(build({ siteUrl }));
  }

  if (!response?.ok) {
    // Resend says why (unverified domain, bad key…); its reply never includes the key.
    const reason = response
      ? oneLine((await response.text().catch(() => "")).slice(0, 300))
      : "no response";
    console.error(
      `[contact] Resend refused the message (${response?.status ?? "-"}): ${reason}`,
    );
    return json({ ok: false, error: "send_failed" }, 502);
  }
  const sent = (await response.json().catch(() => null)) as {
    id?: string;
  } | null;
  console.info(`[contact] sent through Resend (id ${sent?.id ?? "unknown"})`);
  return json({ ok: true });
}
