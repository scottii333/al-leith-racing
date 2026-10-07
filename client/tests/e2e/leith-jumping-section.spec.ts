import { expect, type Page, test } from "@playwright/test";

const section = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Leith Jumping" }),
  });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("shows Leith Jumping with a photo, right below the team section", async ({
  page,
}) => {
  await page.goto("/en");
  const jumping = section(page);
  await expect(jumping).toHaveCount(1);
  await expect(jumping.getByText("Introducing")).toBeVisible();
  await expect(
    jumping.getByText(
      "Leith Jumping is the next chapter from Al Leith Racing, the Libyan-owned stable whose horses race in the UAE, the UK and France.",
    ),
  ).toBeVisible();
  // It is a real feature, not a "coming soon" panel.
  await expect(jumping.getByText("Coming soon")).toHaveCount(0);
  const photo = jumping.getByRole("img", {
    name: /chestnut racehorse and its jockey/,
  });
  await expect(photo).toBeVisible();

  const order = await page
    .locator("main > section")
    .evaluateAll((els) =>
      els.map((el) => el.querySelector("h2")?.textContent ?? ""),
    );
  const at = (name: string) => order.findIndex((h) => h.includes(name));
  expect(at("Meet the team")).toBeGreaterThan(-1);
  expect(at("Leith Jumping")).toBe(at("Meet the team") + 1);
  expect(at("Leith Jumping")).toBeLessThan(at("Upcoming races"));
});

test("the photo sits on the right and runs to the edge of the screen", async ({
  page,
}) => {
  await page.goto("/en");
  const jumping = section(page);
  await jumping.scrollIntoViewIfNeeded();
  const text = (await jumping
    .getByRole("heading", { level: 2 })
    .boundingBox())!;
  const photo = (await jumping.locator("img").first().boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(photo.x).toBeGreaterThan(text.x + text.width - 1);
  expect(Math.round(photo.x + photo.width)).toBe(viewport.width);
});

test("uses the footer's navy in light and dark mode", async ({ page }) => {
  await page.goto("/en");
  const footerColour = await page
    .getByRole("contentinfo")
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  await expect(section(page)).toHaveCSS("background-color", footerColour);

  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(section(page)).toHaveCSS("background-color", footerColour);
});

test("the View Leith Jumping button shows the coming-soon message and stays on the page", async ({
  page,
}) => {
  await page.goto("/en");
  const url = page.url();
  const button = section(page).getByRole("button", {
    name: "View Leith Jumping",
  });
  await expect(button).toHaveCSS("cursor", "pointer");
  await button.click();
  await expect(page.getByText("We're building this").first()).toBeVisible();
  expect(page.url()).toBe(url);
});

test("works in Arabic, with the photo mirrored to the left", async ({
  page,
}) => {
  await page.goto("/ar");
  const jumping = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Leith Jumping" }),
  });
  await expect(
    jumping.getByRole("button", { name: "عرض Leith Jumping" }),
  ).toBeVisible();
  await expect(jumping.getByRole("img").first()).toBeVisible();
  await jumping.scrollIntoViewIfNeeded();
  const text = (await jumping
    .getByRole("heading", { level: 2 })
    .boundingBox())!;
  const photo = (await jumping.locator("img").first().boundingBox())!;
  expect(photo.x + photo.width).toBeLessThan(text.x + 1);
});

/** Scrolls so that `share` (0–1) of the section's pinned stretch has gone by. */
async function scrollThrough(page: Page, share: number) {
  await section(page).evaluate((el, at) => {
    const box = el.getBoundingClientRect();
    window.scrollTo(0, box.top + scrollY + (box.height - innerHeight) * at);
  }, share);
  await page.waitForTimeout(1500); // the photo strip finishes gliding
}

test.describe("with motion", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
  });

  test("the text column stays pinned while you scroll through the photos", async ({
    page,
  }) => {
    await page.goto("/en");
    const jumping = section(page);
    const box = (await jumping.boundingBox())!;
    expect(box.height).toBeGreaterThan(page.viewportSize()!.height * 2);

    const heading = jumping.getByRole("heading", { level: 2 });
    await scrollThrough(page, 0);
    const start = (await heading.boundingBox())!.y;
    for (const share of [0.3, 0.6, 0.95]) {
      await scrollThrough(page, share);
      expect(Math.abs((await heading.boundingBox())!.y - start)).toBeLessThan(
        2,
      );
    }
  });

  test("the photo changes three times, sliding sideways", async ({ page }) => {
    await page.goto("/en");
    const jumping = section(page);
    const status = jumping.getByRole("status");
    const strip = jumping.locator("[dir=ltr]").first();
    const slideX = () =>
      strip.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

    await scrollThrough(page, 0);
    await expect(status).toHaveText("Photo 1 of 3");
    expect(await slideX()).toBeCloseTo(0, 0);

    await scrollThrough(page, 0.5);
    await expect(status).toHaveText("Photo 2 of 3");
    const middle = await slideX();
    expect(middle).toBeLessThan(-100);

    await scrollThrough(page, 1);
    await expect(status).toHaveText("Photo 3 of 3");
    expect(await slideX()).toBeLessThan(middle - 100);
    // Each step moves the strip sideways only (never up or down).
    expect(
      await strip.evaluate(
        (el) => new DOMMatrix(getComputedStyle(el).transform).m42,
      ),
    ).toBe(0);
  });

  test("shows which photo is showing", async ({ page }) => {
    await page.goto("/en");
    await scrollThrough(page, 0);
    await expect(section(page).getByText("01 / 03")).toBeVisible();
    await scrollThrough(page, 1);
    await expect(section(page).getByText("03 / 03")).toBeVisible();
  });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("nothing is pinned and the photos are a swipeable row", async ({
    page,
  }) => {
    await page.goto("/en");
    const jumping = section(page);
    const box = (await jumping.boundingBox())!;
    expect(box.height).toBeLessThan(page.viewportSize()!.height * 1.6);
    const row = jumping.locator("[dir=ltr]").first().locator("xpath=..");
    expect(await row.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
      true,
    );
    await expect(jumping.getByRole("status")).toBeHidden();
  });
});
