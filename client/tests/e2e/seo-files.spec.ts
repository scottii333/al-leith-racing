import { expect, test } from "@playwright/test";

test("robots.txt allows the site, hides the API and points at the sitemap", async ({
  request,
}) => {
  const response = await request.get("/robots.txt");
  expect(response.status()).toBe(200);
  const text = await response.text();
  expect(text).toContain("User-Agent: *");
  expect(text).toContain("Allow: /");
  expect(text).toContain("Disallow: /api/");
  expect(text).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/);
});

test("sitemap.xml lists every built page in both languages with its translation", async ({
  request,
}) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  const xml = await response.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  );
  expect(locs).toEqual([
    ...[
      "",
      "/about",
      "/team",
      "/leith-jumping",
      "/achievements",
      "/calendar",
      "/news",
      "/contact",
      "/terms",
      "/privacy",
      "/cookies",
      "/delete-account",
    ].map((path) => (path ? `/en${path}` : "/")),
    ...[
      "",
      "/about",
      "/team",
      "/leith-jumping",
      "/achievements",
      "/calendar",
      "/news",
      "/contact",
      "/terms",
      "/privacy",
      "/cookies",
      "/delete-account",
    ].map((path) => `/ar${path}`),
  ]);
  expect(xml).toContain('hreflang="ar" href="http');
  expect(xml).toContain('hreflang="x-default"');
  // The legal pages are real now, so they are listed too.
  expect(xml).toMatch(/\/en\/(terms|privacy|cookies|delete-account)</);
});
