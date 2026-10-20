import { expect, test } from "@playwright/test";

test("the search window fits the phone and long results scroll inside it", async ({
  page,
}) => {
  await page.goto("/en");
  await page.getByRole("button", { name: "Search" }).click();
  const dialog = page.getByRole("dialog", { name: "Search the site" });
  await dialog.getByRole("searchbox").fill("al leith");
  await expect(
    dialog.getByRole("list", { name: "Race reports" }),
  ).toBeAttached();
  const { width, height } = page.viewportSize()!;
  const box = (await dialog.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
  await expect(dialog.getByRole("button", { name: "Close" })).toBeInViewport();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
