import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";

import { routing } from "@/i18n/routing";
import { isAppHost, MEMBERS_APP_PATH } from "@/lib/app-site";
import { LEGAL_ROUTES } from "@/lib/legal-routes";
import { NAV_ROUTES } from "@/lib/nav-routes";
import { SITE_URL } from "@/lib/seo";

const handleLocale = createMiddleware(routing);

const isLocale = (segment: string) =>
  (routing.locales as readonly string[]).includes(segment);

/**
 * app.al-leithracing.com has one page in two languages. "/" picks the
 * visitor's language like the website does, /en and /ar show the app page,
 * and any other address goes to the same address on the website.
 */
function appSite(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/") return handleLocale(request);

  const segment = pathname.replace(/^\/|\/$/g, "");
  if (isLocale(segment)) {
    return NextResponse.rewrite(
      new URL(`${MEMBERS_APP_PATH}/${segment}`, request.url),
    );
  }
  const inner = segment.match(/^members-app\/([a-z]{2})$/);
  if (inner && isLocale(inner[1])) {
    return NextResponse.redirect(new URL(`/${inner[1]}`, request.url), 308);
  }
  // Only the path is copied onto the website's address, so "//other-site.com" can never send a visitor away.
  const website = new URL(SITE_URL);
  website.pathname = pathname;
  website.search = search;
  return NextResponse.redirect(website, 308);
}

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
  if (isAppHost(request.headers.get("host"))) return appSite(request);

  const { pathname } = request.nextUrl;
  // The app page already carries its language (/members-app/en), so it skips the website's language step.
  if (pathname.startsWith(`${MEMBERS_APP_PATH}/`)) return NextResponse.next();

  const response = handleLocale(request);
  const location = response.headers.get("location");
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
