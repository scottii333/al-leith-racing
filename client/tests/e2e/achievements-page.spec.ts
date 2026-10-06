import { expect, type Page, test } from "@playwright/test";

const section = (page: Page, heading: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name: heading }) });

test.beforeEach(async ({ page }) => {
  await page.goto("/en/achievements");
});

test("has one h1 and a lead with the wins per country", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1, name: "Achievements" })).toBeVisible();
  await expect(page.getByText(/12 wins confirmed in official race results since July 2025: 6 in the UAE, 5 in the UK and 1 in France/)).toBeVisible();
});

test("shows the five big wins newest first, the Abbaye with its race photo", async ({ page }) => {
  const big = section(page, "The big wins").getByRole("listitem");
  await expect(big).toHaveCount(5);
  await expect(big.first()).toContainText("Prix de l'Abbaye de Longchamp, ParisLongchamp");
  await expect(big.first().getByRole("img", { name: /wins the Prix de l'Abbaye/ })).toBeVisible();
  await expect(big.last()).toContainText("UAE Breeders' Cup for Arabian Purebreds, Abu Dhabi");
});

test("the form guide lists all 12 wins, newest first, each with a real date", async ({ page }) => {
  const rows = section(page, "Every win, race by race").getByRole("listitem");
  await expect(rows).toHaveCount(12);
  await expect(rows.first().locator("time")).toHaveAttribute("datetime", "2026-10-04");
  await expect(rows.last()).toContainText("EBF Restricted Novice Stakes, Catterick");
  const dates = await rows.locator("time").evaluateAll((els) =>
    els.map((el) => el.getAttribute("datetime")!),
  );
  expect([...dates].sort().reverse()).toEqual(dates);
});

test("describes every win to search engines as a race", async ({ page }) => {
  await expect(page).toHaveTitle(/Al Leith Racing achievements/);
  const graph = JSON.parse(
    await page.locator('script[type="application/ld+json"]').first().textContent() ?? "{}",
  )["@graph"];
  const races = graph[0].mainEntity.itemListElement;
  expect(races).toHaveLength(12);
  expect(races[0].item["@type"]).toBe("SportsEvent");
  expect(races[0].item.startDate).toBe("2026-10-04");
});

test("works in Arabic, right to left", async ({ page }) => {
  await page.goto("/ar/achievements");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1, name: "الإنجازات" })).toBeVisible();
  await expect(section(page, "كل فوز، سباقًا بسباق").getByRole("listitem")).toHaveCount(12);
});
