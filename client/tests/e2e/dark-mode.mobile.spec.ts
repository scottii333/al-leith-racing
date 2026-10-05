import { expect, test } from "@playwright/test";

test("the mobile menu panel stays light in dark mode", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    sessionStorage.setItem("alr-gate-shown", "1");
  });
  await page.goto("/en");
  await page.getByRole("button", { name: "Menu" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  const [r, g, b] = (await sheet.evaluate((el) => getComputedStyle(el).backgroundColor))
    .match(/\d+/g)!
    .map(Number);
  expect((r + g + b) / 3).toBeGreaterThan(230);
});
