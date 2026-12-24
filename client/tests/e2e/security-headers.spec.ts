import { expect, type Page, test } from "@playwright/test";

import { LEGAL_ROUTES } from "../../src/lib/legal-routes";
import { NAV_ROUTES } from "../../src/lib/nav-routes";

// The members' app page has its own address (members-app.spec.ts).
const APP = `http://app.localhost:${process.env.PLAYWRIGHT_PORT ?? 3100}`;

const PAGES = [
  "",
  ...NAV_ROUTES.map((route) => `/${route}`),
  ...LEGAL_ROUTES.map((route) => `/${route}`),
];

/** Everything the browser refuses to load or run from now on, on any page this tab opens. */
async function watchBlocked(page: Page) {
  const blocked: string[] = [];
  await page.exposeFunction("reportBlocked", (what: string) =>
    blocked.push(what),
  );
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      (
        window as unknown as { reportBlocked: (what: string) => void }
      ).reportBlocked(
        `${location.href}: ${event.effectiveDirective} ${event.blockedURI}`,
      );
    });
  });
  return blocked;
}

test("every answer carries the security headers", async ({ request }) => {
  for (const path of [
    "/",
    "/en/contact",
    "/ar",
    "/not-a-page",
    "/sitemap.xml",
    "/leith-logo.png",
    "/api/search/en",
    `${APP}/en`,
  ]) {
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
  test(`no page in ${locale} needs something the rules block`, async ({
    page,
  }) => {
    test.slow();
    const blocked = await watchBlocked(page);
    for (const address of [
      ...PAGES.map((path) => `/${locale}${path}`),
      `${APP}/${locale}`,
    ]) {
      await page.goto(address);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForLoadState("networkidle");
    }
    expect(blocked).toEqual([]);
  });
}

test("the thank-you confetti still runs after a message is sent", async ({
  page,
}) => {
  const blocked = await watchBlocked(page);
  await page.route("**/api/contact", (route) =>
    route.fulfill({ json: { ok: true } }),
  );
  await page.goto("/en/contact");
  const form = page.getByRole("region", { name: "Send us a message" });
  await form.getByLabel("Full name").fill("Sara Al Mansoori");
  await form.getByLabel("Email address").fill("sara@example.com");
  await form.getByLabel("Mobile number").fill("55 123 4567");
  await form.getByRole("combobox", { name: /Concern/ }).click();
  await page
    .getByRole("option", { name: "Partnership or sponsorship" })
    .click();
  await form.getByLabel("Message").fill("We would like to visit the stables.");
  // The confetti draws in a worker, the one thing on the site the browser builds by itself.
  const confetti = page.waitForEvent("worker");
  await form.getByRole("button", { name: "Send your message" }).click();
  await confetti;
  expect(blocked).toEqual([]);
});

test("a script or a frame from another site is refused", async ({ page }) => {
  const blocked = await watchBlocked(page);
  await page.goto("/en");
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.src = "https://example.com/script.js";
    const frame = document.createElement("iframe");
    frame.src = "https://example.com/";
    document.body.append(script, frame);
  });
  await expect
    .poll(() => blocked.map((line) => line.split(": ")[1]).sort())
    .toEqual([
      "frame-src https://example.com",
      "script-src-elem https://example.com/script.js",
    ]);
});
