import { expect, type Page, test } from "@playwright/test";

const country = (page: Page, name: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name }) });

test.beforeEach(async ({ page }) => {
  await page.goto("/en/team");
});

test("has one h1 and groups the team by country", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1, name: "The team" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "United Arab Emirates",
    "United Kingdom",
    "France",
  ]);
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(15);
});

test("each trainer has a short note, then the horses they train underneath", async ({ page }) => {
  const uk = country(page, "United Kingdom");
  const burke = uk.getByRole("article");
  await expect(burke.getByRole("heading", { level: 3, name: "Karl Burke" })).toBeVisible();
  await expect(burke.getByText("Trainer · UK")).toBeVisible();
  await expect(burke.getByText(/Prix de l'Abbaye de Longchamp/)).toBeVisible();
  await expect(burke.getByText("4 horses")).toBeVisible();
  await expect(burke.getByRole("listitem")).toHaveText([
    /Ezz Al Leith/,
    /Shoumokh Al Leith/,
    /Zaeer Al Leith/,
    /Miss Yechance/,
  ]);
});

test("a shared stable shows both trainers above one list of horses", async ({ page }) => {
  const stable = country(page, "United Arab Emirates")
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { level: 3, name: "Antonio Cintra" }) });
  await expect(stable.getByRole("heading", { level: 3, name: "Julio Olascoaga" })).toBeVisible();
  await expect(stable.getByText("15 horses")).toBeVisible();
  await expect(stable.getByRole("listitem")).toHaveCount(15);
});

test("lists all 55 horses, with portraits for everyone who has one", async ({ page }) => {
  await expect(page.locator("main article li")).toHaveCount(55);
  await expect(page.locator("main article img")).toHaveCount(14);
  await expect(page.getByText("Photo coming soon")).toHaveCount(1);
});

test("a link to a person lands on their entry", async ({ page }) => {
  await page.goto("/en/team#watson");
  await expect(page.locator("#watson")).toBeInViewport();
  await expect(page.locator("#watson")).toContainText("Doug Watson");
});

test("describes the team to search engines with each person", async ({ page }) => {
  await expect(page).toHaveTitle(/The Al Leith Racing team/);
  const graph = JSON.parse(
    await page.locator('script[type="application/ld+json"]').first().textContent() ?? "{}",
  )["@graph"];
  const people = graph[0].mainEntity.itemListElement.map((entry: { item: { name: string } }) => entry.item.name);
  expect(people).toHaveLength(15);
  expect(people).toContain("Audrey de Clerck");
});

test("works in Arabic, right to left", async ({ page }) => {
  await page.goto("/ar/team");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1, name: "الفريق" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "كارل بيرك" })).toBeVisible();
});
