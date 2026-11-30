import { expect, test } from "@playwright/test";

test("the contact section fits the phone screen", async ({ page }) => {
  await page.goto("/en");
  const contact = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Talk to the stable" }),
  });
  await contact.scrollIntoViewIfNeeded();
  await expect(
    contact.getByRole("heading", { level: 3, name: "Visit the stables" }),
  ).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
