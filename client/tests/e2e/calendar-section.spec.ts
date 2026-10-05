import { expect, type Page, test } from "@playwright/test";

const section = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", {
      level: 2,
      name: /Upcoming races|السباقات القادمة/,
    }),
  });

test("shows a strip of upcoming dates, soonest first", async ({ page }) => {
  await page.goto("/en");
  const chips = section(page).getByRole("list").first().getByRole("button");
  await expect(chips).toHaveCount(8);
  await expect(chips.first()).toContainText("Wed 14 Oct");
  await expect(chips.first()).toContainText("Meydan");
  await expect(chips.first()).toContainText("Trial race");
  await expect(chips.nth(1)).toContainText("Sat 24 Oct");
  await expect(chips.nth(1)).toContainText("Major race");
  await expect(section(page).getByText("Sample fixtures")).toHaveCount(0);
});

test("lists the month's meetings and a season grid, and the arrows change month", async ({
  page,
}) => {
  await page.goto("/en");
  const races = section(page);
  await expect(races.getByText("OCTOBER 2026", { exact: false }).first()).toBeVisible();
  await expect(races.getByText("2 meetings")).toBeVisible();
  await expect(races.getByRole("heading", { level: 3, name: "Meydan" })).toBeVisible();

  await expect(races.getByRole("button", { name: "Previous month" })).toBeDisabled();
  await races.getByRole("button", { name: "Next month" }).click();
  await expect(races.getByText("2 meetings")).toBeVisible();
  await expect(races.getByRole("heading", { level: 3, name: "Jebel Ali" }).first()).toBeVisible();
  await expect(races.getByText("November 2026").first()).toBeVisible();
});

test("nothing in the section leaves the site; the header button shows coming soon", async ({
  page,
}) => {
  await page.goto("/en");
  const url = page.url();
  const links = section(page).getByRole("link");
  await expect(links).toHaveCount(1);
  await expect(links.first()).toHaveAttribute("href", "/en/calendar");
  await expect(links.first()).not.toHaveAttribute("target", /.+/);
  await links.first().click();
  await expect(page.getByText("We're building this").first()).toBeVisible();
  expect(page.url()).toBe(url);
});

test("clicking a race card or a date chip shows a coming-soon toast and stays on the page", async ({
  page,
}) => {
  await page.goto("/en");
  const url = page.url();
  await section(page).getByRole("button", { name: /Race card/ }).first().click();
  await expect(page.getByText("We're building this").first()).toBeVisible();
  await section(page).getByRole("list").first().getByRole("button").first().click();
  expect(page.url()).toBe(url);
});

test("clicking a day in the season grid highlights that run in the list without leaving", async ({
  page,
}) => {
  await page.goto("/en");
  const races = section(page);
  const url = page.url();
  const day = races.getByRole("button", { name: /^24 — Al Ain/ });
  const row = races.locator("li[data-selected]").filter({ hasText: "Autumn Sprint Stakes" });
  await expect(row).toHaveAttribute("data-selected", "false");
  await day.click();
  await expect(day).toHaveAttribute("aria-pressed", "true");
  await expect(row).toHaveAttribute("data-selected", "true");
  expect(page.url()).toBe(url);
});

test("shows translated content in Arabic", async ({ page }) => {
  await page.goto("/ar");
  const races = section(page);
  await expect(
    page.getByRole("heading", { level: 2, name: "السباقات القادمة" }),
  ).toBeVisible();
  await expect(races.getByText("تقويم الموسم")).toBeVisible();
  await expect(races.getByRole("heading", { level: 3, name: "ميدان" })).toBeVisible();
});

test("the legend lists the five UAE racecourses and both race types", async ({ page }) => {
  await page.goto("/en");
  const board = page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name: "Upcoming races" }) });
  for (const name of ["Meydan", "Jebel Ali", "Abu Dhabi", "Al Ain", "Sharjah", "Major race", "Trial race"]) {
    await expect(board.getByRole("listitem").filter({ hasText: new RegExp(`^${name}$`) }).first()).toBeVisible();
  }
});
