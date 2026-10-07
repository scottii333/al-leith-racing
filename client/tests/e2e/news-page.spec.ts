import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/en/news");
});

test("has one h1 and a facts-only lead", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "News" }),
  ).toBeVisible();
  await expect(
    page.getByText(/Each one is written from the official race result/),
  ).toBeVisible();
});

test("a marquee scrolls every report's headline", async ({ page }) => {
  const marquee = page.getByRole("region", { name: "Latest race reports" });
  await expect(
    marquee.getByText("Miss Yechance wins at ParisLongchamp").first(),
  ).toBeVisible();
  await expect(
    marquee.locator("ul").first().locator("li:not([aria-hidden])"),
  ).toHaveCount(11);
});

test("leads with the newest report and its photo", async ({ page }) => {
  const lead = page.locator("#report-yechance");
  await expect(lead.getByRole("heading", { level: 2 })).toHaveText(
    "Miss Yechance wins at ParisLongchamp",
  );
  await expect(lead.getByText("Latest report")).toBeVisible();
  await expect(lead.locator("time")).toHaveAttribute("datetime", "2026-10-04");
  await expect(
    lead.getByRole("img", {
      name: /Prix de l'Abbaye de Longchamp 2026 banner/,
    }),
  ).toBeVisible();
});

test("indexes the other 10 reports, newest first, one per confirmed win", async ({
  page,
}) => {
  const index = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "All race reports" }),
  });
  const reports = index.getByRole("article");
  await expect(reports).toHaveCount(10);
  await expect(reports.first().getByRole("heading", { level: 3 })).toHaveText(
    "Miss Yechance wins at Newbury",
  );
  await expect(reports.last().getByRole("heading", { level: 3 })).toHaveText(
    "Miss Yechance wins at Catterick",
  );
  const dates = await reports
    .locator("time")
    .evaluateAll((els) => els.map((el) => el.getAttribute("datetime")!));
  expect([...dates].sort().reverse()).toEqual(dates);
});

test("the pinned photo follows the report being read", async ({ page }) => {
  const counter = page.getByText(/^\d{2} \/ 11$/);
  await expect(counter).toHaveText("02 / 11");
  await page.locator("#report-vercors").scrollIntoViewIfNeeded();
  await page.mouse.move(10, 10);
  await page.evaluate(() =>
    document
      .getElementById("report-vercors")!
      .scrollIntoView({ block: "center" }),
  );
  await expect(counter).toHaveText("05 / 11");
});

test("a link to a report lands on it", async ({ page }) => {
  await page.goto("/en/news#report-thunder");
  await expect(
    page.locator("#report-thunder").getByRole("heading", { level: 3 }),
  ).toBeInViewport();
});

test("describes every report to search engines", async ({ page }) => {
  await expect(page).toHaveTitle(/Al Leith Racing news/);
  const graph = JSON.parse(
    (await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent()) ?? "{}",
  )["@graph"];
  const reports = graph[0].mainEntity.itemListElement;
  expect(reports).toHaveLength(11);
  // Each report is a news article with a date, a picture and an author, so
  // search engines and AI answers can cite it properly.
  const first = reports[0].item;
  expect(first["@type"]).toBe("NewsArticle");
  expect(first.datePublished).toBe("2026-10-04");
  expect(first.image).toMatch(/^https?:\/\/.+\/_next\/static\/media\//);
  expect(first.about.startDate).toBe("2026-10-04");
  // The organization it points at is described in the same graph.
  const organization = graph.find(
    (node: { "@type": string }) => node["@type"] === "SportsOrganization",
  );
  expect(first.publisher["@id"]).toBe(organization["@id"]);
  expect(first.author["@id"]).toBe(organization["@id"]);
});

test("works in Arabic, right to left", async ({ page }) => {
  await page.goto("/ar/news");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", { level: 1, name: "الأخبار" }),
  ).toBeVisible();
  await expect(page.locator("#report-yechance h2")).toContainText(
    "فوز Miss Yechance",
  );
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("every report is shown straight away", async ({ page }) => {
    await page.goto("/en/news");
    await expect(page.locator("main [data-reveal]")).toHaveCount(0);
  });
});
