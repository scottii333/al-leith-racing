import { expect, type Page, test } from "@playwright/test";

/**
 * Search-engine and AI-answer checks for a newly added win, using Spareo's
 * Prix Mushrae (Group 3, Toulouse, 1 November 2026) — the newest win. What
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
const listOf = async <T,>(page: Page) =>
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
    venue: "Toulouse",
    category: "Group 3 · France",
    headline: "Spareo wins at Toulouse",
  },
  ar: {
    venue: "تولوز",
    category: "المجموعة الثالثة · فرنسا",
    headline: "فوز Spareo في تولوز",
  },
} as const;

for (const locale of ["en", "ar"] as const) {
  const words = WORDS[locale];

  test.describe(`/${locale}`, () => {
    test("Achievements describes Spareo's win as a race, with its grade, place and own link", async ({
      page,
    }) => {
      await page.goto(`/${locale}/achievements`);
      const [event] = await listOf<Event>(page);
      expect(event["@type"]).toBe("SportsEvent");
      expect(event.name).toBe("Prix Mushrae");
      expect(event.startDate).toBe("2026-11-01");
      expect(event.endDate).toBe("2026-11-01");
      expect(event.performer.name).toBe("Spareo");
      expect(event.location.name).toBe(words.venue);
      expect(event.location.address.addressCountry).toBe("FR");
      // The grade a visitor reads is also in the structured data.
      expect(event.description).toContain(words.category);
      expect(event.description).toContain("1:43.80");
      expect(event.url).toMatch(new RegExp(`/${locale}/achievements#win-spareo$`));
      expect(event.image).toMatch(/^https?:\/\/.+spareo-toulouse\./);
      // …and that link lands on a card that says the same thing.
      const card = page.locator("#win-spareo");
      await expect(card).toContainText(words.category);
      await expect(card.locator("time")).toHaveAttribute(
        "datetime",
        "2026-11-01",
      );
    });

    test("Calendar lists it first, with the grade in its description", async ({
      page,
    }) => {
      await page.goto(`/${locale}/calendar`);
      const [event] = await listOf<Event>(page);
      expect(event.name).toBe("Prix Mushrae");
      expect(event.startDate).toBe("2026-11-01");
      expect(event.location.address.addressCountry).toBe("FR");
      expect(event.description).toContain(words.category);
      expect(event.url).toMatch(new RegExp(`/${locale}/calendar#day-spareo$`));
    });

    test("News publishes it first, as an article with the trophy photo and the race it is about", async ({
      page,
    }) => {
      await page.goto(`/${locale}/news`);
      const [article] = await listOf<Article>(page);
      expect(article["@type"]).toBe("NewsArticle");
      expect(article.headline).toBe(words.headline);
      expect(article.datePublished).toBe("2026-11-01");
      expect(article.url).toMatch(new RegExp(`/${locale}/news#report-spareo$`));
      // The News uses its own photo, not the win card's race photo.
      expect(article.image).toMatch(/spareo-prix-mushrae-presentation\./);
      expect(article.about["@type"]).toBe("SportsEvent");
      expect(article.about.name).toBe("Prix Mushrae");
      expect(article.about.description).toContain(words.category);
      expect(article.about.location.address.addressCountry).toBe("FR");
      await expect(page.locator("#report-spareo h2")).toHaveText(words.headline);
    });
  });
}

test("the page descriptions carry the live win and racecourse counts, 15 wins at 12 racecourses", async ({
  page,
}) => {
  const description = async (path: string) => {
    await page.goto(path);
    return page
      .locator('meta[name="description"]')
      .getAttribute("content");
  };
  expect(await description("/en/calendar")).toContain(
    "15 wins at 12 racecourses",
  );
  expect(await description("/en/news")).toContain("all 15 Al Leith Racing wins");
  expect(await description("/ar/news")).toContain("الـ15");
});

test("the sitemap says when the pages built from the wins last changed, and guesses for no others", async ({
  request,
}) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const entry = (path: string) =>
    xml.split("<url>").find((block) => block.includes(`${path}</loc>`)) ?? "";
  for (const path of ["/en/achievements", "/en/news", "/ar/achievements", "/ar/news"]) {
    expect(entry(path), path).toContain("<lastmod>2026-11-01</lastmod>");
  }
  for (const path of ["/en", "/en/about", "/en/team", "/en/calendar", "/en/contact"]) {
    const block = entry(path);
    expect(block, path).not.toBe("");
    expect(block, path).not.toContain("<lastmod>");
  }
});

test("search finds Spareo by horse, race or racecourse, and opens his report and win card", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/team");
  await page.getByRole("button", { name: "Search" }).click();
  const dialog = page.getByRole("dialog");
  for (const query of ["spareo", "mushrae", "toulouse"]) {
    await dialog.getByRole("searchbox").fill(query);
    await expect(
      dialog
        .getByRole("list", { name: "Race reports" })
        .getByRole("link", { name: /Spareo wins at Toulouse/ }),
      query,
    ).toBeVisible();
  }
  await dialog.getByRole("searchbox").fill("spareo");
  await dialog
    .getByRole("list", { name: "Wins" })
    .getByRole("link", { name: /Prix Mushrae/ })
    .click();
  await expect(page).toHaveURL(/\/en\/achievements#win-spareo$/);
  await expect(page.locator("#win-spareo")).toBeInViewport();
});
