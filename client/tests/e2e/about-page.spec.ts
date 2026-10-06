import { expect, type Page, test } from "@playwright/test";

const section = (page: Page, heading: string | RegExp) =>
  page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name: heading }) });

test.beforeEach(async ({ page }) => {
  await page.goto("/en/about");
});

test("has one h1, the facts-only lead and the racing manager's quote", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1, name: "About Al Leith Racing" })).toBeVisible();
  await expect(page.getByText(/Libyan-owned racing stable/)).toBeVisible();
  await expect(page.getByText(/55 Thoroughbreds and Purebred Arabians at 14 stables/)).toBeVisible();
  const quote = page.locator("figure").filter({ has: page.locator("blockquote") });
  await expect(quote).toContainText("Today is a huge achievement for Libya");
  await expect(quote).toContainText("Dr Ahmed Saleh Ali Al Ansari");
  await expect(page.getByText(/\[Placeholder\]/)).toHaveCount(0);
});

test("breadcrumb leads home and marks About as the current page", async ({ page }) => {
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(crumbs.getByText("About")).toHaveAttribute("aria-current", "page");
  await crumbs.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL(/\/en$/);
});

test("the three countries show horses, stables and wins counted from the data", async ({ page }) => {
  const countries = section(page, "Racing in three countries");
  const expected = [
    ["United Arab Emirates", "30", "5", "6"],
    ["United Kingdom", "4", "1", "5"],
    ["France", "21", "8", "1"],
  ] as const;
  for (const [name, horses, stables, wins] of expected) {
    const column = countries.getByRole("article").filter({
      has: page.getByRole("heading", { level: 3, name }),
    });
    await expect(column.getByRole("definition").nth(0)).toHaveText(horses);
    await expect(column.getByRole("definition").nth(1)).toHaveText(stables);
    await expect(column.getByRole("definition").nth(2)).toHaveText(wins);
  }
  await expect(countries.getByText("Newbury, York, Newcastle, Haydock, and Catterick")).toBeVisible();
});

test("signposts lead to the Team and Achievements pages", async ({ page }) => {
  await page.getByRole("link", { name: "Meet the team" }).click();
  await expect(page).toHaveURL(/\/en\/team$/);
  await page.goto("/en/about");
  await page.getByRole("link", { name: "See every win" }).click();
  await expect(page).toHaveURL(/\/en\/achievements$/);
});

test("the contact button opens the contact page", async ({ page }) => {
  await page.getByRole("link", { name: "Contact the stable" }).click();
  await expect(page).toHaveURL(/\/en\/contact$/);
});

test("describes the stable to search engines and AI answers", async ({ page }) => {
  await expect(page).toHaveTitle(/About Al Leith Racing/);
  const description = await page.locator('meta[name="description"]').getAttribute("content");
  expect(description).toContain("55 horses at 14 stables");
  const graph = JSON.parse(
    await page.locator('script[type="application/ld+json"]').first().textContent() ?? "{}",
  )["@graph"] as { "@type": string; name?: string }[];
  expect(graph.map((item) => item["@type"])).toEqual(["AboutPage", "SportsOrganization", "BreadcrumbList"]);
  expect(graph[1].name).toBe("Al Leith Racing");
});

test("works in Arabic, right to left, with the brand name kept", async ({ page }) => {
  await page.goto("/ar/about");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1, name: "عن Al Leith Racing" })).toBeVisible();
  await expect(section(page, "السباق في ثلاث دول").getByRole("article")).toHaveCount(3);
});
