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

test("on a phone the text stays on top while the photos below change sideways", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/en");
  const section = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Leith Jumping" }),
  });
  const heading = section.getByRole("heading", { level: 2 });
  const status = section.getByRole("status");
  const go = async (share: number) => {
    await section.evaluate((el, at) => {
      const box = el.getBoundingClientRect();
      window.scrollTo({
        top: box.top + scrollY + (box.height - innerHeight) * at,
        behavior: "instant",
      });
    }, share);
    await page.waitForTimeout(1500);
  };
  await go(0);
  const start = (await heading.boundingBox())!.y;
  await expect(status).toHaveText("Photo 1 of 3");
  await go(0.5);
  expect(Math.abs((await heading.boundingBox())!.y - start)).toBeLessThan(2);
  await expect(status).toHaveText("Photo 2 of 3");
  await go(1);
  expect(Math.abs((await heading.boundingBox())!.y - start)).toBeLessThan(2);
  await expect(status).toHaveText("Photo 3 of 3");
  // The photos stay below the text, inside the screen.
  const photo = (await section.locator("img").nth(2).boundingBox())!;
  expect(photo.y).toBeGreaterThan(start);
  expect(photo.x).toBeGreaterThanOrEqual(0);
});
