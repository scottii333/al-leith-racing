import { expect, type Page, test } from "@playwright/test";

const track = (page: Page, name: string) =>
  page.getByRole("region", { name }).locator('[class*="animate-[marquee"]');
const translateX = (page: Page, name: string) =>
  track(page, name).evaluate(
    (el) => new DOMMatrix(getComputedStyle(el).transform).m41,
  );

test("shows the partners strip between the About and Team sections", async ({
  page,
}) => {
  await page.goto("/en");
  const strip = page.getByRole("region", { name: "Our partners" });
  await expect(strip.getByRole("listitem")).toHaveCount(8);
  await expect(strip.getByText("Meydan Feeds").first()).toBeAttached();

  const order = await page.evaluate(() => {
    const y = (el: Element | null) => el!.getBoundingClientRect().top + scrollY;
    const heading = (text: RegExp) =>
      [...document.querySelectorAll("h2")].find((h) =>
        text.test(h.textContent!),
      )!;
    return [
      y(heading(/A Libyan stable/)),
      y(document.querySelector('section[aria-label="Our partners"]')),
      y(heading(/Meet the team/)),
    ];
  });
  expect(order[0]).toBeLessThan(order[1]);
  expect(order[1]).toBeLessThan(order[2]);
});

test("the strip scrolls left in English and right in Arabic", async ({
  page,
}) => {
  await page.goto("/en");
  const start = await translateX(page, "Our partners");
  await page.waitForTimeout(1_000);
  expect(await translateX(page, "Our partners")).toBeLessThan(start);

  await page.goto("/ar");
  const arStart = await translateX(page, "شركاؤنا");
  await page.waitForTimeout(1_000);
  expect(await translateX(page, "شركاؤنا")).toBeGreaterThan(arStart);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("stays still", async ({ page }) => {
    await page.goto("/en");
    const start = await translateX(page, "Our partners");
    await page.waitForTimeout(1_000);
    expect(await translateX(page, "Our partners")).toBe(start);
  });
});
