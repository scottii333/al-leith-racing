import { expect, test } from "@playwright/test";

test("an unknown address shows the custom 404 inside the site layout", async ({
  page,
}) => {
  const response = await page.goto("/en/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "This page has left the paddock.",
    }),
  ).toBeVisible();
  // The usual header and footer are still there.
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
  // Search engines are told not to list it.
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
  // …and it never claims the homepage (or any page) as its own address.
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
});

test("a missing page deeper in a section also shows it", async ({ page }) => {
  const response = await page.goto("/en/team/nobody");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { level: 1, name: /left the paddock/ }),
  ).toBeVisible();
});

test("an address with no language is sent to English, then shows the 404", async ({
  page,
}) => {
  await page.goto("/this-page-does-not-exist");
  await expect(page).toHaveURL(/\/en\/this-page-does-not-exist$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /left the paddock/ }),
  ).toBeVisible();
});

test("offers a way home and to every page", async ({ page }) => {
  await page.goto("/en/nope");
  const pages = page.getByRole("navigation", { name: "Pages" });
  for (const name of [
    "About",
    "Team",
    "Leith Jumping",
    "Achievements",
    "Calendar",
    "News",
    "Contact Us",
  ]) {
    await expect(pages.getByRole("link", { name })).toBeVisible();
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("link", { name: "Back to the homepage" }).click();
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
});

test("works in Arabic, right to left", async ({ page }) => {
  const response = await page.goto("/ar/nope");
  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "هذه الصفحة غادرت الإسطبل.",
    }),
  ).toBeVisible();
});
