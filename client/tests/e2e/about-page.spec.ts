import { expect, type Page, test } from "@playwright/test";

const section = (page: Page, heading: string | RegExp) =>
  page
    .locator("section")
    .filter({ has: page.getByRole("heading", { level: 2, name: heading }) });

test.beforeEach(async ({ page }) => {
  await page.goto("/en/about");
});

test("has one h1, the facts-only lead and the racing manager's quote", async ({
  page,
}) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "About Al Leith Racing" }),
  ).toBeVisible();
  await expect(page.getByText(/Libyan-owned racing stable/)).toBeVisible();
  await expect(
    page.getByText(/55 Thoroughbreds and Purebred Arabians at 14 stables/),
  ).toBeVisible();
  const quote = page
    .locator("figure")
    .filter({ has: page.locator("blockquote") });
  await expect(quote).toContainText("Today is a huge achievement for Libya");
  await expect(quote).toContainText("Dr Ahmed Saleh Ali Al Ansari");
  await expect(page.getByText(/\[Placeholder\]/)).toHaveCount(0);
});

test("the country being read stays pinned beside the details and changes as you scroll", async ({
  page,
}) => {
  const countries = section(page, "Racing in three countries");
  const pinned = countries
    .locator('[aria-hidden="true"]')
    .filter({ hasText: "United Arab Emirates" });
  await countries
    .getByRole("heading", { level: 3, name: "United Arab Emirates" })
    .scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  await expect(pinned.getByText("United Arab Emirates")).toBeVisible();

  await countries
    .getByRole("heading", { level: 3, name: "France" })
    .scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  const panel = countries
    .locator('[aria-hidden="true"] > div')
    .filter({ hasText: "France" });
  await expect(panel).toHaveCSS("opacity", "1");
  const heading = await countries
    .getByRole("heading", { level: 2 })
    .boundingBox();
  expect(heading!.y).toBeGreaterThanOrEqual(0);
});

test("the introduction shows the Prix de l'Abbaye winner's enclosure photo", async ({
  page,
}) => {
  await expect(
    page.getByRole("img", {
      name: /Prix de l'Abbaye de Longchamp 2026 banner/,
    }),
  ).toBeVisible();
});

test("a marquee scrolls the racecourses the stable competes at", async ({
  page,
}) => {
  const marquee = page.getByRole("region", { name: "Where we compete" });
  await expect(marquee.getByText("MEYDAN (UAE)").first()).toBeVisible();
  await expect(
    marquee.getByText("PARISLONGCHAMP (FRANCE)").first(),
  ).toBeAttached();
});

test("signposts lead to the Team and Achievements pages", async ({ page }) => {
  await page.getByRole("link", { name: "Meet the team" }).click();
  await expect(page).toHaveURL(/\/en\/team$/);
  await page.goto("/en/about");
  await page.getByRole("link", { name: "See every win" }).click();
  await expect(page).toHaveURL(/\/en\/achievements$/);
});

test("the contact button opens the contact page", async ({ page }) => {
  // Without the fade-in, the button is not still moving when it is clicked.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.getByRole("link", { name: "Contact the stable" }).click();
  await expect(page).toHaveURL(/\/en\/contact$/);
});

test("describes the stable to search engines and AI answers", async ({
  page,
}) => {
  await expect(page).toHaveTitle(/About Al Leith Racing/);
  const description = await page
    .locator('meta[name="description"]')
    .getAttribute("content");
  expect(description).toContain("55 horses at 14 stables");
  const graph = JSON.parse(
    (await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent()) ?? "{}",
  )["@graph"] as { "@type": string; name?: string }[];
  expect(graph.map((item) => item["@type"])).toEqual([
    "AboutPage",
    "SportsOrganization",
    "BreadcrumbList",
  ]);
  expect(graph[1].name).toBe("Al Leith Racing");
});

test("works in Arabic, right to left, with the brand name kept", async ({
  page,
}) => {
  await page.goto("/ar/about");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", { level: 1, name: "عن Al Leith Racing" }),
  ).toBeVisible();
  await expect(
    section(page, "السباق في ثلاث دول").getByRole("article"),
  ).toHaveCount(3);
});
