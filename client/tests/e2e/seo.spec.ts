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
const LEGAL = ["/terms", "/privacy", "/cookies", "/delete-account"];

/** A page's address: the English homepage is the bare "/". */
const address = (locale: string, path: string) =>
  locale === "en" && path === "" ? "/" : `/${locale}${path}`;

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
      expect(new URL(canonical!).pathname).toBe(address(locale, path));
      // Each page points at its translation, and x-default is the English page.
      const other = locale === "en" ? "ar" : "en";
      const linkPath = async (lang: string) =>
        new URL(
          (await page
            .locator(`link[rel="alternate"][hreflang="${lang}"]`)
            .getAttribute("href"))!,
        ).pathname;
      expect(await linkPath(other)).toBe(address(other, path));
      expect(await linkPath("x-default")).toBe(address("en", path));

      expect(await meta(page, "og:image")).toMatch(/opengraph-image/);
      expect(await meta(page, "twitter:card")).toBe("summary_large_image");
      expect(await meta(page, "twitter:image")).toMatch(/twitter-image/);
      expect(await meta(page, "og:locale")).toBe(
        locale === "ar" ? "ar_AR" : "en_US",
      );
    });
  }
}

for (const locale of ["en", "ar"]) {
  for (const path of [...PAGES, ...LEGAL]) {
    test(`/${locale}${path} is shared under its own title, description and address, with the brand named once (and only the homepage title starting with it)`, async ({
      page,
    }) => {
      await page.goto(`/${locale}${path}`);
      const title = await page.title();
      const description = (await meta(page, "description"))!;
      const canonical = await page
        .locator('link[rel="canonical"]')
        .getAttribute("href");

      // The share card says what the tab says, not the homepage's words.
      expect(await meta(page, "og:title")).toBe(title);
      expect(await meta(page, "twitter:title")).toBe(title);
      expect(await meta(page, "og:description")).toBe(description);
      expect(await meta(page, "twitter:description")).toBe(description);
      expect(await meta(page, "og:url")).toBe(canonical);
      expect(await meta(page, "og:type")).toBe("website");

      // "About Al Leith Racing | Al Leith Racing" would name the brand twice.
      expect(title.split("Al Leith Racing")).toHaveLength(2);
      // Only the homepage leads with the name, so it is the page that answers a
      // search for "al leith racing"; the others lead with their topic.
      expect(title.startsWith("Al Leith Racing")).toBe(path === "");
    });
  }
}

test("inner pages are not shared with the homepage's title or description", async ({
  page,
}) => {
  await page.goto("/en");
  const homeTitle = await meta(page, "og:title");
  const homeDescription = await meta(page, "og:description");
  for (const path of [...PAGES.slice(1), ...LEGAL]) {
    await page.goto(`/en${path}`);
    expect(await meta(page, "og:title"), path).not.toBe(homeTitle);
    expect(await meta(page, "og:description"), path).not.toBe(homeDescription);
  }
});

test("both languages describe one organization, with the same address (id)", async ({
  page,
}) => {
  const organizationId = async (locale: string, path: string) => {
    await page.goto(`/${locale}${path}`);
    const graph = JSON.parse(
      (await page
        .locator('script[type="application/ld+json"]')
        .first()
        .textContent())!,
    )["@graph"] as { "@type": string; "@id": string; url: string }[];
    return graph.find((node) => node["@type"] === "SportsOrganization")!;
  };
  const english = await organizationId("en", "");
  const arabic = await organizationId("ar", "");
  expect(arabic["@id"]).toBe(english["@id"]);
  // The homepage at the top of the domain, as Google's site-name guide asks.
  expect(new URL(english["@id"]).pathname).toBe("/");
  expect(english.url).toMatch(/^https?:\/\/[^/]+\/$/);
  expect(new URL(english["@id"]).hash).toBe("#organization");
  expect(arabic.url).toBe(english.url);
  // Another page in Arabic points at the same entry.
  expect((await organizationId("ar", "/about"))["@id"]).toBe(english["@id"]);
});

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
  // It opens with the name, so it answers a search for "al leith racing".
  expect(description).toMatch(/^Al Leith Racing is a Libyan-owned stable/);
  expect(description).toContain("100+ horses in Libya");
  expect(description).toContain("including a Group 1 at Longchamp");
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
  // The other spellings people search for lead to this site, for the stable
  // and for the website alike.
  for (const node of graph) {
    expect(node.name).toBe("Al Leith Racing");
    expect(node.alternateName).toEqual(
      expect.arrayContaining([
        "Alleith Racing",
        "alleithracing",
        "Al-Leith Racing",
        "Al Laith Racing",
        "الليث للسباقات",
      ]),
    );
  }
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
      "/delete-account",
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
      // Google and Bing cut a description after about 160 characters.
      expect(
        description.length,
        `/${locale}${path} has a description of ${description.length} characters`,
      ).toBeLessThanOrEqual(160);
      seen.set(description, `/${locale}${path}`);
    }
  }
});
