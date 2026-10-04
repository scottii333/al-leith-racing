import { expect, test } from "@playwright/test";

const NAV = ["About", "Team", "Achievements", "Calendar", "News", "Contact Us"];

test.beforeEach(async ({ page }) => {
  await page.goto("/en");
});

test("shows all main nav links and marks the current page", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "Main" });
  for (const label of NAV) {
    await expect(nav.getByRole("link", { name: label })).toBeVisible();
  }

  await nav.getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/en\/about$/);
  await expect(nav.getByRole("link", { name: "About" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("logo links home", async ({ page }) => {
  await page.goto("/en/news");
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Al Leith Racing — home" })
    .click();
  await expect(page).toHaveURL(/\/en$/);
});

test("language switcher swaps locale and keeps the current page", async ({
  page,
}) => {
  await page.goto("/en/team");
  await page.getByRole("combobox", { name: "Language" }).click();
  await page.getByRole("option", { name: "العربية" }).click();
  await expect(page).toHaveURL(/\/ar\/team$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("theme toggle switches to dark and persists across reloads", async ({
  page,
}) => {
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(html).toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);
});

test("search button shows the coming-soon toast", async ({ page }) => {
  await page.getByRole("button", { name: "Search" }).click();
  await expect(
    page.getByText("We're building this — check back soon."),
  ).toBeVisible();
});

test("header turns into the floating bar after scrolling", async ({ page }) => {
  const bar = page.locator("header [data-scrolled]");
  await expect(bar).toHaveAttribute("data-scrolled", "false");
  await page.mouse.wheel(0, 600);
  await expect(bar).toHaveAttribute("data-scrolled", "true");
});
