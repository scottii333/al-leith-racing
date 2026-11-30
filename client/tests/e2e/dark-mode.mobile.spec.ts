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
  const [r, g, b] = (
    await sheet.evaluate((el) => getComputedStyle(el).backgroundColor)
  )
    .match(/\d+/g)!
    .map(Number);
  expect((r + g + b) / 3).toBeGreaterThan(230);
});

test("the mobile language pills stay readable in dark mode", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    sessionStorage.setItem("alr-gate-shown", "1");
  });
  await page.goto("/en");
  await page.getByRole("button", { name: "Menu" }).click();
  const sheet = page.getByRole("dialog");
  const active = sheet.getByRole("radio", { name: "English" });
  const inactive = sheet.getByRole("radio", { name: "العربية" });
  await expect(active).toHaveCSS("background-color", "rgb(29, 52, 86)");
  await expect(active).toHaveCSS("color", "rgb(255, 255, 255)");
  const [r, g, b] = (
    await inactive.evaluate((el) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 1;
      const ctx = cv.getContext("2d")!;
      ctx.fillStyle = getComputedStyle(el).color;
      ctx.fillRect(0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data];
    })
  ).slice(0, 3);
  expect(r + g + b).toBeLessThan(300); // dark navy ink, not pale text lost on the light pill
});
