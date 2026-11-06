import { expect, type Page, test } from "@playwright/test";

/**
 * Search-engine and AI-answer checks for a newly added win, using Karama Al
 * Leith's Prix du Clos Guiot (maiden race, Marseille, 5 November 2026) — the newest win. What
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
    venue: "Marseille",
    category: "Maiden race · France",
    headline: "Karama Al Leith wins at Marseille",
  },
  ar: {
    venue: "مرسيليا",
    category: "سباق مبتدئين · فرنسا",
    headline: "فوز Karama Al Leith في مرسيليا",
  },
} as const;

for (const locale of ["en", "ar"] as const) {
  const words = WORDS[locale];

  test.describe(`/${locale}`, () => {
    test("Achievements describes Karama Al Leith's win as a race, with its race type, place and own link", async ({
      page,
    }) => {
      await page.goto(`/${locale}/achievements`);
      const [event] = await listOf<Event>(page);
      expect(event["@type"]).toBe("SportsEvent");
      expect(event.name).toBe("Prix du Clos Guiot");
      expect(event.startDate).toBe("2026-11-05");
      expect(event.endDate).toBe("2026-11-05");
      expect(event.performer.name).toBe("Karama Al Leith");
      expect(event.location.name).toBe(words.venue);
      expect(event.location.address.addressCountry).toBe("FR");
      // The race type a visitor reads is also in the structured data.
      expect(event.description).toContain(words.category);
      expect(event.description).toContain("1:30.5");
      expect(event.url).toMatch(
        new RegExp(`/${locale}/achievements#win-karama$`),
      );
      expect(event.image).toMatch(/^https?:\/\/.+karama-al-leith-marseille\./);
      // …and that link lands on a card that says the same thing.
      const card = page.locator("#win-karama");
      await expect(card).toContainText(words.category);
      await expect(card.locator("time")).toHaveAttribute(
        "datetime",
        "2026-11-05",
      );
    });

    test("Calendar lists it first, with the race type in its description", async ({
      page,
    }) => {
      await page.goto(`/${locale}/calendar`);
      const [event] = await listOf<Event>(page);
      expect(event.name).toBe("Prix du Clos Guiot");
      expect(event.startDate).toBe("2026-11-05");
      expect(event.location.address.addressCountry).toBe("FR");
      expect(event.description).toContain(words.category);
      expect(event.url).toMatch(new RegExp(`/${locale}/calendar#day-karama$`));
    });

    test("News publishes it first, as an article with the parade photo and the race it is about", async ({
      page,
    }) => {
      await page.goto(`/${locale}/news`);
      const [article] = await listOf<Article>(page);
      expect(article["@type"]).toBe("NewsArticle");
      expect(article.headline).toBe(words.headline);
      expect(article.datePublished).toBe("2026-11-05");
      expect(article.url).toMatch(new RegExp(`/${locale}/news#report-karama$`));
      // The News uses its own photo, not the win card's race photo.
      expect(article.image).toMatch(/karama-al-leith-marseille-parade\./);
      expect(article.about["@type"]).toBe("SportsEvent");
      expect(article.about.name).toBe("Prix du Clos Guiot");
      expect(article.about.description).toContain(words.category);
      expect(article.about.location.address.addressCountry).toBe("FR");
      await expect(page.locator("#report-karama h2")).toHaveText(
        words.headline,
      );
    });
  });
}

test("the page descriptions carry the live win and racecourse counts, 16 wins at 13 racecourses", async ({
  page,
}) => {
  const description = async (path: string) => {
    await page.goto(path);
    return page.locator('meta[name="description"]').getAttribute("content");
  };
  expect(await description("/en/calendar")).toContain(
    "16 wins at 13 racecourses",
  );
  expect(await description("/en/news")).toContain(
    "all 16 Al Leith Racing wins",
  );
  expect(await description("/ar/news")).toContain("الـ16");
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
    expect(entry(path), path).toContain("<lastmod>2026-11-05</lastmod>");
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

test("search finds Karama Al Leith by horse, race or racecourse, and opens her report and win card", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/team");
  await page.getByRole("button", { name: "Search" }).click();
  const dialog = page.getByRole("dialog");
  for (const query of ["karama", "clos guiot", "marseille"]) {
    await dialog.getByRole("searchbox").fill(query);
    await expect(
      dialog
        .getByRole("list", { name: "Race reports" })
        .getByRole("link", { name: /Karama Al Leith wins at Marseille/ }),
      query,
    ).toBeVisible();
  }
  await dialog.getByRole("searchbox").fill("karama");
  await dialog
    .getByRole("list", { name: "Wins" })
    .getByRole("link", { name: /Prix du Clos Guiot/ })
    .click();
  await expect(page).toHaveURL(/\/en\/achievements#win-karama$/);
  await expect(page.locator("#win-karama")).toBeInViewport();
});
