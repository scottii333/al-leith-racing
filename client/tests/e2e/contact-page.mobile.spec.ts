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

test("after sending on a phone the page glides to the very top of Contact Us", async ({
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
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  await send.click();

  await expect(f.getByText("Thank you — message received")).toBeAttached();
  // All the way up (the top of the page), reached by scrolling, not jumping.
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
    .toBe(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
});
