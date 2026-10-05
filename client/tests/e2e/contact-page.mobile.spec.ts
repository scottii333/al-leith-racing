import { expect, test } from "@playwright/test";

test("the contact page fits the phone and the country list stays on screen", async ({ page }) => {
  await page.goto("/en/contact");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const f = page.getByRole("region", { name: "Send us a message" });
  await f.getByRole("combobox", { name: /Country code/ }).click();
  const popup = page.getByPlaceholder("Search country or code").locator("xpath=ancestor::div[contains(@class,'border-navy-200')][1]");
  const box = await popup.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});
