import { expect, type Page, test } from "@playwright/test";

const PAGES = [
  "",
  "/about",
  "/team",
  "/achievements",
  "/calendar",
  "/news",
  "/leith-jumping",
  "/contact",
];
const LEGAL = ["/terms", "/privacy", "/cookies"];

const meta = (page: Page, key: string) =>
  page
    .locator(`meta[name="${key}"], meta[property="${key}"]`)
    .first()
    .getAttribute("content");

for (const locale of ["en", "ar"]) {
  for (const path of PAGES) {
    test(`/${locale}${path} has a title, description, canonical, language links and a share picture`, async ({
      page,
    }) => {
      await page.goto(`/${locale}${path}`);
      expect((await page.title()).length).toBeGreaterThan(15);
      expect((await meta(page, "description"))!.length).toBeGreaterThan(80);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

      const canonical = await page
        .locator('link[rel="canonical"]')
        .getAttribute("href");
      expect(new URL(canonical!).pathname).toBe(`/${locale}${path}`);
      // Each page points at its translation, and x-default is the English page.
      const other = locale === "en" ? "ar" : "en";
      await expect(
        page.locator(`link[rel="alternate"][hreflang="${other}"]`),
      ).toHaveAttribute("href", new RegExp(`/${other}${path}$`));
      await expect(
        page.locator('link[rel="alternate"][hreflang="x-default"]'),
      ).toHaveAttribute("href", new RegExp(`/en${path}$`));

      expect(await meta(page, "og:image")).toMatch(/opengraph-image/);
      expect(await meta(page, "twitter:card")).toBe("summary_large_image");
      expect(await meta(page, "twitter:image")).toMatch(/twitter-image/);
      expect(await meta(page, "og:locale")).toBe(
        locale === "ar" ? "ar_AR" : "en_US",
      );
    });
  }
}

test("the share picture is a real 1200 × 630 image", async ({
  page,
  request,
}) => {
  await page.goto("/en");
  const url = new URL((await meta(page, "og:image"))!);
  const response = await request.get(url.pathname);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/png");
  const png = await response.body();
  // PNG header, then width and height as big-endian numbers.
  expect(png.readUInt32BE(16)).toBe(1200);
  expect(png.readUInt32BE(20)).toBe(630);
});

test("the homepage describes the stable with its real numbers, and states who it is to search engines", async ({
  page,
}) => {
  await page.goto("/en");
  const description = (await meta(page, "description"))!;
  expect(description).toContain("101+ horses at 13 stables in Libya");
  expect(description).toContain("Prix de l'Abbaye de Longchamp");
  expect(await meta(page, "og:description")).toBe(description);

  const graph = JSON.parse(
    (await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent())!,
  )["@graph"] as Record<string, unknown>[];
  expect(graph.map((node) => node["@type"])).toEqual([
    "SportsOrganization",
    "WebSite",
  ]);
  expect(graph[0].logo).toMatch(/\/leith-logo\.png$/);
  expect((graph[1].publisher as { "@id": string })["@id"]).toBe(
    graph[0]["@id"],
  );
});

for (const path of LEGAL) {
  test(`${path} is a real page that search engines may list`, async ({
    page,
  }) => {
    await page.goto(`/en${path}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    expect((await meta(page, "description"))!.length).toBeGreaterThan(80);
  });
}

test("there is one answer about languages: no extra HTTP header disagreeing with the page", async ({
  request,
}) => {
  const response = await request.get("/en");
  expect(response.headers()["link"] ?? "").not.toContain("hreflang");
});

test("what is already on screen when a page opens is never hidden and faded back in", async ({
  page,
}) => {
  await page.goto("/en/contact");
  const hidden = await page.evaluate(
    () =>
      Array.from(document.querySelectorAll('[data-reveal="hidden"]')).filter(
        (el) => {
          const box = el.getBoundingClientRect();
          return box.top < innerHeight && box.bottom > 0;
        },
      ).length,
  );
  expect(hidden).toBe(0);
});

test("every page has its own description, in both languages", async ({
  page,
}) => {
  test.setTimeout(90_000);
  for (const locale of ["en", "ar"]) {
    const seen = new Map<string, string>();
    for (const path of [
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
    ]) {
      await page.goto(`/${locale}${path}`);
      const description =
        (await page
          .locator('meta[name="description"]')
          .getAttribute("content")) ?? "";
      expect(
        seen.get(description),
        `/${locale}${path} repeats the description of ${seen.get(description)}`,
      ).toBeUndefined();
      seen.set(description, `/${locale}${path}`);
    }
  }
});
