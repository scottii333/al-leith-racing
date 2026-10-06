import { expect, test } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

test("the cookie banner fits the phone and its buttons are easy to tap", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  const banner = page.getByRole("dialog", { name: "Cookies and your privacy" });
  await expect(banner).toBeVisible({ timeout: 6_000 });
  const { width, height } = page.viewportSize()!;
  const box = (await banner.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
  for (const name of ["Accept all", "Essential only"]) {
    const button = (await banner.getByRole("button", { name }).boundingBox())!;
    expect(button.height).toBeGreaterThanOrEqual(44);
  }
  await banner.getByRole("button", { name: "Customize" }).click();
  const open = (await banner.boundingBox())!;
  expect(open.y).toBeGreaterThanOrEqual(0);
  expect(open.y + open.height).toBeLessThanOrEqual(height);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
