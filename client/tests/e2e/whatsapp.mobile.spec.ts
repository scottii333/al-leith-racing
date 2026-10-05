import { expect, test } from "@playwright/test";

test("the WhatsApp button stays on screen and the dialog fits the phone", async ({
  page,
}) => {
  await page.goto("/en");
  const button = page.getByRole("button", { name: "Chat with us on WhatsApp" });
  const { width, height } = page.viewportSize()!;
  const box = (await button.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
  expect(box.width).toBeGreaterThanOrEqual(44);

  await button.click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  const dialogBox = (await dialog.boundingBox())!;
  expect(dialogBox.x).toBeGreaterThanOrEqual(0);
  expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(width);
});
