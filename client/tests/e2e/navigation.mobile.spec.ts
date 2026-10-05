import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/en");
});

test("desktop nav and inline language switcher are hidden on mobile", async ({
  page,
}) => {
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
  await expect(page.getByRole("banner").getByRole("link", { name: "العربية" })).toBeHidden();
});

test("hamburger opens the menu sheet with links and the language switcher", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Menu" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("link", { name: "Calendar" })).toBeVisible();
  await expect(sheet.getByRole("link", { name: "العربية" })).toBeVisible();

  await sheet.getByRole("link", { name: "Calendar" }).click();
  await expect(page.getByText("We're building this").first()).toBeVisible();
  await expect(page).toHaveURL(/\/en$/);
  await expect(sheet).toBeHidden();
});

test("layout does not overflow horizontally", async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
