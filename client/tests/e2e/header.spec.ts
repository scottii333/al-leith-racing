import { expect, test } from "@playwright/test";

const NAV = [
  "About",
  "Team",
  "Leith Jumping",
  "Achievements",
  "Calendar",
  "News",
  "Contact Us",
];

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

  // Every page in the menu is built, so each link opens its page.
  await nav.getByRole("link", { name: "Calendar" }).click();
  await expect(page).toHaveURL(/\/en\/calendar$/);
  await expect(nav.getByRole("link", { name: "Calendar" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  // About is built, so its link opens the page and is marked as current.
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
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
});

test("language switcher swaps locale and keeps the current page", async ({
  page,
}) => {
  await page.goto("/en/team");
  await page.getByRole("banner").getByRole("link", { name: "العربية" }).click();
  await expect(page).toHaveURL(/\/ar\/team$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("banner").getByRole("link", { name: "English" }),
  ).toBeVisible();
});

test("the language button is a single toggle, not a dropdown", async ({
  page,
}) => {
  const button = page
    .getByRole("banner")
    .getByRole("link", { name: "العربية" });
  await expect(button).toHaveAttribute("href", "/ar");
  await expect(button).toHaveAttribute("lang", "ar");
  await expect(page.getByRole("combobox", { name: "Language" })).toHaveCount(0);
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

test("search button opens a themed dialog on the latest race reports, and typing finds pages", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Search" }).click();
  const dialog = page.getByRole("dialog", { name: "Search the site" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("searchbox")).toBeFocused();
  const latest = dialog.getByRole("list", { name: "Latest race reports" });
  await expect(latest.getByRole("link")).toHaveCount(5);
  await expect(latest.getByRole("link").first()).toContainText(
    "Ezz Al Leith wins at Chelmsford City",
  );
  await expect(dialog.getByRole("list", { name: "Pages" })).toHaveCount(0);

  await dialog.getByRole("searchbox").fill("tea");
  const pages = dialog.getByRole("list", { name: "Pages" });
  await expect(pages.getByRole("link")).toHaveCount(1);
  await expect(pages.getByRole("link", { name: "Team" })).toBeVisible();

  await dialog.getByRole("searchbox").fill("zzz");
  await expect(dialog.getByText("Nothing matches your search.")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("picking a search result closes the dialog and opens that page", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Search" }).click();
  const dialog = page.getByRole("dialog", { name: "Search the site" });
  await dialog.getByRole("searchbox").fill("news");
  await dialog.getByRole("searchbox").press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/en\/news$/);
});

test("the search dialog works in Arabic", async ({ page }) => {
  await page.goto("/ar");
  await page.getByRole("button", { name: "بحث" }).click();
  const dialog = page.getByRole("dialog", { name: "ابحث في الموقع" });
  await expect(dialog).toBeVisible();
  await expect(
    dialog
      .getByRole("list", { name: "أحدث تقارير السباقات" })
      .getByRole("link"),
  ).toHaveCount(5);
});

test("the header logo gets a light backing in dark mode, like the footer", async ({
  page,
}) => {
  const box = page
    .getByRole("banner")
    .getByRole("link", { name: "Al Leith Racing — home" })
    .locator("span")
    .first();
  await expect(box).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(box).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("header turns into the floating bar after scrolling", async ({ page }) => {
  const bar = page.locator("header [data-scrolled]");
  await expect(bar).toHaveAttribute("data-scrolled", "false");
  await page.mouse.wheel(0, 600);
  await expect(bar).toHaveAttribute("data-scrolled", "true");
});
