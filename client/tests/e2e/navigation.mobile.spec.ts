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
  await expect(sheet.getByText("Language")).toBeVisible();
  const ar = sheet.getByRole("radio", { name: "العربية" });
  const en = sheet.getByRole("radio", { name: "English" });
  await expect(en).toHaveAttribute("aria-checked", "true");
  await expect(ar).toHaveAttribute("aria-checked", "false");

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

test("picking the other language in the mobile menu navigates and keeps the page", async ({
  page,
}) => {
  await page.goto("/en/team");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog").getByRole("radio", { name: "العربية" }).click();
  await page.waitForURL(/\/ar\/team$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});
