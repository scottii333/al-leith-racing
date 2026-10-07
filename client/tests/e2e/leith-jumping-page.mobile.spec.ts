import { expect, test } from "@playwright/test";

test("the Leith Jumping page fits the phone, in two columns, and the viewer fits too", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/leith-jumping");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const buttons = page
    .getByRole("region", { name: "From the arena" })
    .getByRole("button");
  await expect(buttons).toHaveCount(8);
  const first = (await buttons.nth(0).boundingBox())!;
  const second = (await buttons.nth(1).boundingBox())!;
  // Two columns on a phone: the second photo sits beside or under, never off screen.
  expect(second.x + second.width).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
  expect(first.width).toBeLessThan(page.viewportSize()!.width * 0.6);

  await buttons.nth(0).scrollIntoViewIfNeeded();
  await buttons.nth(0).click();
  const viewer = page.getByRole("dialog", {
    name: "Leith Jumping photographs",
  });
  await expect(viewer).toBeVisible();
  for (const name of ["Close", "Previous photo", "Next photo"]) {
    const box = (await viewer.getByRole("button", { name }).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }
});
