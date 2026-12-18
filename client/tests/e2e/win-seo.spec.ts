import { expect, type Page, test } from "@playwright/test";

/**
 * Search-engine and AI-answer checks for a newly added win, using Al Laith's
 * UAE Breeders' Cup (Purebred Arabian, Abu Dhabi, 12 December 2026) — the newest UAE win. What
 * the structured data says must match what a visitor reads on the page.
 */

type Event = {
  "@type": string;
  name: string;
  url?: string;
  startDate: string;
  endDate: string;
  description: string;
  image: string;
  performer: { name: string };
  location: { name: string; address: { addressCountry: string } };
};

type Article = {
  "@type": string;
  headline: string;
  datePublished: string;
  url: string;
  image: string;
  about: Event;
};

/** The page's first structured-data node: a list of races or articles, newest first. */
const listOf = async <T>(page: Page) =>
  (
    JSON.parse(
      (await page
        .locator('script[type="application/ld+json"]')
        .first()
        .textContent())!,
    )["@graph"][0].mainEntity.itemListElement as { item: T }[]
  ).map((entry) => entry.item);

const RACE: Record<"en" | "ar", string> = {
  en: "UAE Breeders' Cup for Arabian Purebreds",
  ar: "كأس بريدرز الإمارات للخيل العربية الأصيلة",
};

const WORDS = {
  en: {
    venue: "Abu Dhabi",
    category: "Purebred Arabian · UAE",
    headline: "Al Laith wins at Abu Dhabi",
    jockey: "Connor Beasley",
  },
  ar: {
    venue: "أبوظبي",
    category: "خيل عربية أصيلة · الإمارات",
    headline: "فوز Al Laith في أبوظبي",
    jockey: "كونور بيزلي",
  },
} as const;

for (const locale of ["en", "ar"] as const) {
  const words = WORDS[locale];

  test.describe(`/${locale}`, () => {
    test("Achievements describes Al Laith's 2026 win as a race, with its race type, place and own link", async ({
      page,
    }) => {
      await page.goto(`/${locale}/achievements`);
      // Newest first: Ezz Al Leith's Chelmsford win is first, Al Laith's is second.
      const [, event] = await listOf<Event>(page);
      expect(event["@type"]).toBe("SportsEvent");
      expect(event.name).toBe(RACE[locale]);
      expect(event.startDate).toBe("2026-12-12");
      expect(event.endDate).toBe("2026-12-12");
      expect(event.performer.name).toBe("Al Laith");
      expect(event.location.name).toBe(words.venue);
      expect(event.location.address.addressCountry).toBe("AE");
      // The race type a visitor reads is also in the structured data.
      expect(event.description).toContain(words.category);
      expect(event.description).toContain(words.jockey);
      expect(event.url).toMatch(
        new RegExp(`/${locale}/achievements#win-alLaith2026$`),
      );
      expect(event.image).toMatch(
        /^https?:\/\/.+al-laith-uae-breeders-cup-2026\./,
      );
      // …and that link lands on a card that says the same thing.
      const card = page.locator("#win-alLaith2026");
      await expect(card).toContainText(words.category);
      await expect(card.locator("time")).toHaveAttribute(
        "datetime",
        "2026-12-12",
      );
    });

    test("Calendar leaves it to Achievements, on the page and in its structured data", async ({
      page,
    }) => {
      await page.goto(`/${locale}/calendar`);
      await expect(page.locator("#day-alLaith2026")).toHaveCount(0);
      const graph = await page
        .locator('script[type="application/ld+json"]')
        .first()
        .textContent();
      expect(graph).not.toContain("Breeders");
    });

    test("News publishes it as an article with its race photo and the race it is about", async ({
      page,
    }) => {
      await page.goto(`/${locale}/news`);
      // Newest first: Ezz Al Leith's Chelmsford report is first, Al Laith's is second.
      const [, article] = await listOf<Article>(page);
      expect(article["@type"]).toBe("NewsArticle");
      expect(article.headline).toBe(words.headline);
      expect(article.datePublished).toBe("2026-12-12");
      expect(article.url).toMatch(
        new RegExp(`/${locale}/news#report-alLaith2026$`),
      );
      // Without a News photo of its own, the article uses the win card's photo.
      expect(article.image).toMatch(/al-laith-uae-breeders-cup-2026\./);
      expect(article.about["@type"]).toBe("SportsEvent");
      expect(article.about.name).toBe(RACE[locale]);
      expect(article.about.description).toContain(words.category);
      expect(article.about.location.address.addressCountry).toBe("AE");
      await expect(page.locator("#report-alLaith2026 h3")).toHaveText(
        words.headline,
      );
    });
  });
}

test("the News description carries the live win count", async ({ page }) => {
  const description = async (path: string) => {
    await page.goto(path);
    return page.locator('meta[name="description"]').getAttribute("content");
  };
  expect(await description("/en/news")).toContain(
    "all 23 Al Leith Racing wins",
  );
  expect(await description("/ar/news")).toContain("الـ23");
});

test("the sitemap says when the pages built from the wins last changed, and guesses for no others", async ({
  request,
}) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const entry = (path: string) =>
    xml.split("<url>").find((block) => block.includes(`${path}</loc>`)) ?? "";
  for (const path of [
    "/en/achievements",
    "/en/news",
    "/ar/achievements",
    "/ar/news",
  ]) {
    expect(entry(path), path).toContain("<lastmod>2026-12-17</lastmod>");
  }
  for (const path of [
    "/",
    "/en/about",
    "/en/team",
    "/en/calendar",
    "/en/contact",
  ]) {
    const block = entry(path);
    expect(block, path).not.toBe("");
    expect(block, path).not.toContain("<lastmod>");
  }
});

test("search finds Al Laith's 2026 win by jockey or race, and opens his report and win card", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/team");
  await page.getByRole("button", { name: "Search" }).click();
  const dialog = page.getByRole("dialog");
  // Al Laith has two Abu Dhabi reports, so these words find only the 2026 one.
  for (const query of ["beasley", "connor beasley abu dhabi"]) {
    await dialog.getByRole("searchbox").fill(query);
    await expect(
      dialog
        .getByRole("list", { name: "Race reports" })
        .getByRole("link", { name: /Al Laith wins at Abu Dhabi/ }),
      query,
    ).toBeVisible();
  }
  await dialog.getByRole("searchbox").fill("beasley");
  await dialog
    .getByRole("list", { name: "Wins" })
    .getByRole("link", { name: /UAE Breeders' Cup for Arabian Purebreds/ })
    .click();
  await expect(page).toHaveURL(/\/en\/achievements#win-alLaith2026$/);
  await expect(page.locator("#win-alLaith2026")).toBeInViewport();
});
