import { expect, type Page, test } from "@playwright/test";

/**
 * Search-engine and AI-answer checks for a newly added win, using Majd Al
 * Leith's Azizi Riviera (maiden race, Meydan, 20 November 2026) — the newest win. What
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

const WORDS = {
  en: {
    venue: "Meydan",
    category: "Maiden race · UAE",
    headline: "Majd Al Leith wins at Meydan",
    jockey: "Daniel Tudhope",
  },
  ar: {
    venue: "ميدان",
    category: "سباق مبتدئين · الإمارات",
    headline: "فوز Majd Al Leith في ميدان",
    jockey: "دانيال تدهوب",
  },
} as const;

for (const locale of ["en", "ar"] as const) {
  const words = WORDS[locale];

  test.describe(`/${locale}`, () => {
    test("Achievements describes Majd Al Leith's win as a race, with its race type, place and own link", async ({
      page,
    }) => {
      await page.goto(`/${locale}/achievements`);
      const [event] = await listOf<Event>(page);
      expect(event["@type"]).toBe("SportsEvent");
      expect(event.name).toBe("Azizi Riviera");
      expect(event.startDate).toBe("2026-11-20");
      expect(event.endDate).toBe("2026-11-20");
      expect(event.performer.name).toBe("Majd Al Leith");
      expect(event.location.name).toBe(words.venue);
      expect(event.location.address.addressCountry).toBe("AE");
      // The race type a visitor reads is also in the structured data.
      expect(event.description).toContain(words.category);
      expect(event.description).toContain(words.jockey);
      expect(event.url).toMatch(
        new RegExp(`/${locale}/achievements#win-majd$`),
      );
      expect(event.image).toMatch(/^https?:\/\/.+majd-al-leith-meydan\./);
      // …and that link lands on a card that says the same thing.
      const card = page.locator("#win-majd");
      await expect(card).toContainText(words.category);
      await expect(card.locator("time")).toHaveAttribute(
        "datetime",
        "2026-11-20",
      );
    });

    test("Calendar shows it to visitors but leaves its structured data to Achievements", async ({
      page,
    }) => {
      await page.goto(`/${locale}/calendar`);
      await expect(page.locator("#day-majd")).toBeAttached();
      const graph = await page
        .locator('script[type="application/ld+json"]')
        .first()
        .textContent();
      expect(graph).not.toContain("Azizi Riviera");
    });

    test("News publishes it first, as an article with the timing-board photo and the race it is about", async ({
      page,
    }) => {
      await page.goto(`/${locale}/news`);
      const [article] = await listOf<Article>(page);
      expect(article["@type"]).toBe("NewsArticle");
      expect(article.headline).toBe(words.headline);
      expect(article.datePublished).toBe("2026-11-20");
      expect(article.url).toMatch(new RegExp(`/${locale}/news#report-majd$`));
      // The News uses its own photo, not the win card's race photo.
      expect(article.image).toMatch(/majd-al-leith-meydan-timing-board\./);
      expect(article.about["@type"]).toBe("SportsEvent");
      expect(article.about.name).toBe("Azizi Riviera");
      expect(article.about.description).toContain(words.category);
      expect(article.about.location.address.addressCountry).toBe("AE");
      await expect(page.locator("#report-majd h2")).toHaveText(
        words.headline,
      );
    });
  });
}

test("the page descriptions carry the live win and racecourse counts, 17 wins at 13 racecourses", async ({
  page,
}) => {
  const description = async (path: string) => {
    await page.goto(path);
    return page.locator('meta[name="description"]').getAttribute("content");
  };
  expect(await description("/en/calendar")).toContain(
    "17 wins at 13 racecourses",
  );
  expect(await description("/en/news")).toContain(
    "all 17 Al Leith Racing wins",
  );
  expect(await description("/ar/news")).toContain("الـ17");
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
    expect(entry(path), path).toContain("<lastmod>2026-11-20</lastmod>");
  }
  for (const path of [
    "/en",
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

test("search finds Majd Al Leith by horse or race, and opens his report and win card", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/team");
  await page.getByRole("button", { name: "Search" }).click();
  const dialog = page.getByRole("dialog");
  for (const query of ["majd", "azizi riviera"]) {
    await dialog.getByRole("searchbox").fill(query);
    await expect(
      dialog
        .getByRole("list", { name: "Race reports" })
        .getByRole("link", { name: /Majd Al Leith wins at Meydan/ }),
      query,
    ).toBeVisible();
  }
  await dialog.getByRole("searchbox").fill("majd");
  await dialog
    .getByRole("list", { name: "Wins" })
    .getByRole("link", { name: /Azizi Riviera/ })
    .click();
  await expect(page).toHaveURL(/\/en\/achievements#win-majd$/);
  await expect(page.locator("#win-majd")).toBeInViewport();
});
