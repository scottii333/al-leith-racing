import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";

import { routing } from "@/i18n/routing";

const handleLocale = createMiddleware(routing);

/**
 * The bare address (al-leithracing.com/) is sent to the visitor's language.
 * When that is the English homepage, the move is permanent (308) so Google
 * counts every link to the bare address for /en; Arabic stays temporary
 * because it depends on who is asking.
 */
export default function proxy(request: NextRequest) {
  const response = handleLocale(request);
  const location = response.headers.get("location");
  if (
    request.nextUrl.pathname === "/" &&
    response.status === 307 &&
    location &&
    new URL(location).pathname === `/${routing.defaultLocale}`
  ) {
    return NextResponse.redirect(location, 308);
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|trpc|_next|_vercel|.*\\..*).*)"],
};
