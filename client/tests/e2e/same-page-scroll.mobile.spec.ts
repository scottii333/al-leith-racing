import { expect, test } from "@playwright/test";

test("in the phone menu, pressing the current page's link closes the menu and scrolls to the top", async ({
  page,
}) => {
  await page.goto("/en/about");
  await page.evaluate(() =>
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  );
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(300);
  await page.getByRole("button", { name: "Menu" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("link", { name: "About", exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
    .toBe(0);
  await expect(page).toHaveURL(/\/en\/about$/);
});

test("the logo on the homepage scrolls to the top on a phone", async ({
  page,
}) => {
  await page.goto("/en");
  await page.evaluate(() =>
    window.scrollTo({ top: 2000, behavior: "instant" }),
  );
  await page.getByRole("banner").getByRole("link", { name: /home/i }).click();
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
    .toBe(0);
});
