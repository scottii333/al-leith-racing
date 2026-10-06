import { expect, test } from "@playwright/test";

test("the contact page fits the phone and the country list stays on screen", async ({
  page,
}) => {
  await page.goto("/en/contact");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const f = page.getByRole("region", { name: "Send us a message" });
  await f.getByRole("combobox", { name: /Country code/ }).click();
  const popup = page
    .getByPlaceholder("Search country or code")
    .locator("xpath=ancestor::div[contains(@class,'border-navy-200')][1]");
  const box = await popup.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("after sending on a phone the thank-you is scrolled into view", async ({
  page,
}) => {
  await page.goto("/en/contact");
  const f = page.getByRole("region", { name: "Send us a message" });
  await f.getByLabel("Full name").fill("Sara Al Mansoori");
  await f.getByLabel("Email address").fill("sara@example.com");
  await f.getByLabel("Mobile number").fill("55 123 4567");
  await f.getByRole("combobox", { name: /Concern/ }).click();
  await page
    .getByRole("option", { name: "Partnership or sponsorship" })
    .click();
  await f
    .getByLabel("Message")
    .fill("We would like to talk about sponsoring a race day.");
  // Sending from the bottom of a long form.
  const send = f.getByRole("button", { name: "Send your message" });
  await send.scrollIntoViewIfNeeded();
  await send.click();

  const thanks = f.getByText("Thank you — message received");
  await expect(thanks).toBeVisible();
  await expect
    .poll(async () => {
      const box = (await thanks.boundingBox())!;
      return box.y >= 60 && box.y + box.height <= page.viewportSize()!.height;
    })
    .toBe(true);
});
