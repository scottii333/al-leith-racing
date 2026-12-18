import { expect, type Page, test } from "@playwright/test";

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
    marquee.getByText("Ezz Al Leith wins at Chelmsford City").first(),
  ).toBeVisible();
  await expect(
    marquee.locator("ul").first().locator("li:not([aria-hidden])"),
  ).toHaveCount(23);
});

test("leads with the newest report and its photo", async ({ page }) => {
  const lead = page.locator("#report-ezzChelmsford");
  await expect(lead.getByRole("heading", { level: 2 })).toHaveText(
    "Ezz Al Leith wins at Chelmsford City",
  );
  await expect(lead.getByText("Latest report")).toBeVisible();
  await expect(lead.locator("time")).toHaveAttribute("datetime", "2026-12-17");
  const photo = lead.getByRole("img", {
    name: /Ezz Al Leith, number 1, and his jockey, in navy and silver silks and a pink helmet/,
  });
  await expect(photo).toBeVisible();
  expect(await photo.getAttribute("src")).toContain(
    "ezz-al-leith-chelmsford",
  );
});

test("indexes the other 22 reports, newest first, one per confirmed win", async ({
  page,
}) => {
  const index = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "All race reports" }),
  });
  const reports = index.getByRole("article");
  await expect(reports).toHaveCount(22);
  await expect(reports.first().getByRole("heading", { level: 3 })).toHaveText(
    "Al Laith wins at Abu Dhabi",
  );
  await expect(reports.last().getByRole("heading", { level: 3 })).toHaveText(
    "Miss Yechance wins at Catterick",
  );
  const dates = await reports
    .locator("time")
    .evaluateAll((els) => els.map((el) => el.getAttribute("datetime")!));
  expect([...dates].sort().reverse()).toEqual(dates);
});

test("a report with its own News photo shows it, not the race photo", async ({
  page,
}) => {
  const photo = page.getByRole("img", {
    name: /Majd Al Leith, number 10, .* timing board/,
    includeHidden: true,
  });
  await expect(photo.first()).toBeAttached();
  expect(await photo.first().getAttribute("src")).toContain(
    "majd-al-leith-meydan-timing-board",
  );
});

test("the pinned photo follows the report being read", async ({ page }) => {
  const counter = page.getByText(/^\d{2} \/ 23$/);
  await expect(counter).toHaveText("02 / 23");
  await page.evaluate(() =>
    document
      .getElementById("report-vercors")!
      .scrollIntoView({ block: "center" }),
  );
  await expect(counter).toHaveText("16 / 23");
});

const indexReports = (page: Page) =>
  page
    .locator("section")
    .filter({
      has: page.getByRole("heading", { level: 2, name: "All race reports" }),
    })
    .getByRole("article");

test("the report being read follows the scroll and is highlighted in soft red", async ({
  page,
}) => {
  const vercors = page.locator("#report-vercors");
  await vercors.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(vercors).toHaveAttribute("aria-current", "true");
  await expect(
    indexReports(page).and(page.locator("[aria-current]")),
  ).toHaveCount(1);
  // The headline turns the same red as the labels, over a see-through red background.
  const red = await vercors
    .getByText("Race report", { exact: true })
    .evaluate((el) => getComputedStyle(el).color);
  await expect(vercors.getByRole("heading", { level: 3 })).toHaveCSS(
    "color",
    red,
  );
  const background = await vercors.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  expect(background).not.toBe("rgba(0, 0, 0, 0)");
  // See-through: the colour carries an opacity below 1.
  expect(background).toMatch(/(\/ 0?\.\d+\)|, 0?\.\d+\))$/);
});

test("pointing at another report changes nothing", async ({ page }) => {
  const vercors = page.locator("#report-vercors");
  await vercors.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(vercors).toHaveAttribute("aria-current", "true");
  const next = indexReports(page).nth(15);
  await next.hover();
  await page.waitForTimeout(400);
  await expect(vercors).toHaveAttribute("aria-current", "true");
  await expect(next).not.toHaveAttribute("aria-current");
  await expect(page.getByText(/^\d{2} \/ 23$/)).toHaveText("16 / 23");
});

test("clicking a report glides it to the middle of the screen and highlights it", async ({
  page,
}) => {
  const vercors = page.locator("#report-vercors");
  await vercors.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const next = indexReports(page).nth(15);
  await expect(next.locator("..").locator("..")).toHaveCSS("cursor", "pointer");
  const before = await page.evaluate(() => scrollY);
  await next.getByRole("heading", { level: 3 }).click();
  await expect(next).toHaveAttribute("aria-current", "true");
  await expect(vercors).not.toHaveAttribute("aria-current");
  await expect
    .poll(() =>
      next.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return Math.abs(box.top + box.height / 2 - innerHeight / 2);
      }),
    )
    .toBeLessThan(4);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(before);
  await expect(page.getByText(/^\d{2} \/ 23$/)).toHaveText("17 / 23");
});

test("on the dark page the headline is old-money white over soft red", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  const vercors = page.locator("#report-vercors");
  await vercors.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(vercors).toHaveAttribute("aria-current", "true");
  await expect(vercors.getByRole("heading", { level: 3 })).toHaveCSS(
    "color",
    "rgb(253, 251, 246)",
  );
  // The background is still a see-through old-money red.
  const background = await vercors.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  expect(background).toMatch(/(\/ 0?\.\d+\)|, 0?\.\d+\))$/);
});

test("a link to a report lands on it", async ({ page }) => {
  await page.goto("/en/news#report-thunder");
  await expect(
    page.locator("#report-thunder").getByRole("heading", { level: 3 }),
  ).toBeInViewport();
});

test("describes every report to search engines", async ({ page }) => {
  await expect(page).toHaveTitle("News | Al Leith Racing");
  const graph = JSON.parse(
    (await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent()) ?? "{}",
  )["@graph"];
  const reports = graph[0].mainEntity.itemListElement;
  expect(reports).toHaveLength(23);
  // Each report is a news article with a date, a picture and an author, so
  // search engines and AI answers can cite it properly.
  const first = reports[0].item;
  expect(first["@type"]).toBe("NewsArticle");
  expect(first.datePublished).toBe("2026-12-17");
  expect(first.image).toMatch(/^https?:\/\/.+\/_next\/static\/media\//);
  expect(first.about.startDate).toBe("2026-12-17");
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
  await expect(page.locator("#report-ezzChelmsford h2")).toContainText(
    "فوز Ezz Al Leith",
  );
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("every report is shown straight away", async ({ page }) => {
    await page.goto("/en/news");
    await expect(page.locator("main [data-reveal]")).toHaveCount(0);
  });
});
