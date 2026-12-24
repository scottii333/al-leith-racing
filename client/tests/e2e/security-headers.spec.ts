import { expect, test } from "@playwright/test";

import { LEGAL_ROUTES } from "../../src/lib/legal-routes";
import { NAV_ROUTES } from "../../src/lib/nav-routes";

// The members' app page has its own address (members-app.spec.ts).
const APP = `http://app.localhost:${process.env.PLAYWRIGHT_PORT ?? 3100}`;

const PAGES = [
  "",
  ...NAV_ROUTES.map((route) => `/${route}`),
  ...LEGAL_ROUTES.map((route) => `/${route}`),
];

test("every answer carries the security headers", async ({ request }) => {
  for (const path of ["/", "/en/contact", "/ar", "/sitemap.xml", "/leith-logo.png"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["referrer-policy"], path).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["permissions-policy"], path).toContain("camera=()");
    const policy = headers["content-security-policy"];
    expect(policy, path).toContain("default-src 'self'");
    expect(policy, path).toContain("frame-ancestors 'none'");
    // Only the development server may run text as code.
    expect(policy, path).not.toContain("unsafe-eval");
  }
});

for (const locale of ["en", "ar"]) {
  test(`no page in ${locale} loads something the rules block`, async ({
    page,
  }) => {
    const blocked: string[] = [];
    page.on("console", (message) => {
      if (/Content Security Policy|Refused to/i.test(message.text()))
        blocked.push(`${page.url()}: ${message.text()}`);
    });
    const addresses = PAGES.map((path) => `/${locale}${path}`);
    for (const address of [...addresses, `${APP}/${locale}`]) {
      await page.goto(address);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForLoadState("networkidle");
    }
    expect(blocked).toEqual([]);
  });
}
