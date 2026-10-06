import { expect, test } from "@playwright/test";

test("the Leith Jumping section fits the phone screen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  const section = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Leith Jumping" }),
  });
  await section.scrollIntoViewIfNeeded();
  const box = (await section.boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const button = section.getByRole("button", { name: "View Leith Jumping" });
  expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});
