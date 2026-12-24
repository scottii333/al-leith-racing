import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** The only outside addresses a page may use: Google's "I'm not a robot" box, as Google's own guide lists them. */
const RECAPTCHA = "https://www.google.com/recaptcha/";
const RECAPTCHA_FILES = "https://www.gstatic.com/recaptcha/";
const RECAPTCHA_FRAMES = "https://recaptcha.google.com/recaptcha/";

/** What a page may load and run. Each line is explained in docs/security-headers.md. */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // Next.js writes inline scripts into pages made ahead of time, and only its development server needs eval.
  `script-src 'self' 'unsafe-inline' ${RECAPTCHA} ${RECAPTCHA_FILES}${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${RECAPTCHA}`,
  `frame-src ${RECAPTCHA} ${RECAPTCHA_FRAMES}`,
  // The thank-you confetti draws in a worker made in the browser.
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/:path*", headers: SECURITY_HEADERS }],
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default withNextIntl(nextConfig);
