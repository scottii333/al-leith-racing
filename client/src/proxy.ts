import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";

import { routing } from "@/i18n/routing";
import { LEGAL_ROUTES } from "@/lib/legal-routes";
import { NAV_ROUTES } from "@/lib/nav-routes";

const handleLocale = createMiddleware(routing);

/** The bare address and every real page, written without a language ("/contact"). */
const REAL_PAGES = new Set([
  "/",
  ...NAV_ROUTES.map((route) => `/${route}`),
  ...LEGAL_ROUTES.map((route) => `/${route}`),
]);

/**
 * An address without a language (al-leithracing.com/ or /contact) is sent to
 * the visitor's language. When that is the English page, the move is permanent
 * (308) so Google counts every link to the short address for /en/...; Arabic
 * stays temporary because it depends on who is asking. Only real pages move
 * permanently, so a made-up address is never sent permanently to a 404.
 */
export default function proxy(request: NextRequest) {
  const response = handleLocale(request);
  const location = response.headers.get("location");
  const { pathname } = request.nextUrl;
  if (
    REAL_PAGES.has(pathname) &&
    response.status === 307 &&
    location &&
    new URL(location).pathname ===
      `/${routing.defaultLocale}${pathname === "/" ? "" : pathname}`
  ) {
    return NextResponse.redirect(location, 308);
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|trpc|_next|_vercel|.*\\..*).*)"],
};
