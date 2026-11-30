import { expect, type Page, test } from "@playwright/test";

const rail = (page: Page, name = "Team members — scroll sideways") =>
  page.getByRole("region", { name });

const scrollLeft = (page: Page, name?: string) =>
  rail(page, name).evaluate((el) => Math.abs(el.scrollLeft));

/** Waits until the sideways glide has stopped. */
const settled = (page: Page) =>
  rail(page).evaluate(
    (el) =>
      new Promise<void>((resolve) => {
        let last = -1;
        const tick = () => {
          if (el.scrollLeft === last) return resolve();
          last = el.scrollLeft;
          setTimeout(tick, 150);
        };
        tick();
      }),
  );

test.beforeEach(async ({ page }) => {
  await page.goto("/en");
  await rail(page).scrollIntoViewIfNeeded();
});

test("shows every member as a numbered card in one sideways row", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 2, name: "Meet the team" }),
  ).toBeVisible();
  const cards = rail(page).getByRole("listitem");
  await expect(cards).toHaveCount(14);
  await expect(cards.nth(0)).toContainText("01");
  await expect(cards.nth(0)).toContainText("Karl Burke");
  await expect(cards.nth(13)).toContainText("14");
  await expect(cards.nth(13)).toContainText("Gianluca Bietolini");
});

test("lists the UAE trainers after Karl Burke, each with a photo that loads", async ({
  page,
}) => {
  const names = [
    "Antonio Cintra",
    "Julio Olascoaga",
    "Doug Watson",
    "Ahmad Bin Harmash",
    "Ibrahim Al Hadhrami",
  ];
  const cards = rail(page).getByRole("listitem");
  await expect(cards.first()).toContainText("Trainer · UK");
  for (const [i, name] of names.entries()) {
    const card = cards.nth(i + 1);
    await expect(card).toContainText(name);
    await expect(card).toContainText("Trainer · UAE");
    const photo = card.getByRole("img");
    await photo.scrollIntoViewIfNeeded();
    // The first request for each photo makes Next resize it, so allow extra time.
    await expect
      .poll(
        () =>
          photo.evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
        {
          timeout: 20_000,
        },
      )
      .toBe(true);
  }
});

test("Tahnon Helal Alalawi has a photo that loads, with its description", async ({
  page,
}) => {
  const card = rail(page).getByRole("listitem").nth(7);
  await expect(card).toContainText("Tahnon Helal Alalawi");
  await expect(card).toContainText("Trainer · UAE");
  const photo = card.getByRole("img", {
    name: /Tahnon Helal Alalawi in a white ghutra/,
  });
  await photo.scrollIntoViewIfNeeded();
  await expect
    .poll(
      () =>
        photo.evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        ),
      { timeout: 20_000 },
    )
    .toBe(true);
  await expect(card.locator('img[src*="leith-logo"]')).toHaveCount(0);
});

test("the UAE trainer with no photo shows his initials over the crest, never a coming-soon note", async ({
  page,
}) => {
  const card = rail(page).getByRole("listitem").nth(6);
  await expect(card).toContainText("Ahmed Al Mehairbi");
  await expect(card).toContainText("Trainer · UAE");
  await expect(card.getByRole("img")).toHaveCount(0);
  await expect(card.locator('img[src*="leith-logo"]')).toHaveCount(1);
  await expect(card).not.toContainText(/coming soon/i);
});

test("lists the France trainers at the end, each with a photo that loads", async ({
  page,
}) => {
  const names = [
    "Damien de Watrigant",
    "François Monfort",
    "Jérôme Reynier",
    "Thomas Fourcy",
    "Xavier Thomas-Demeaulte",
    "Gianluca Bietolini",
  ];
  const cards = rail(page).getByRole("listitem");
  for (const [i, name] of names.entries()) {
    const card = cards.nth(i + 8);
    await expect(card).toContainText(name);
    await expect(card).toContainText("Trainer · France");
    const photo = card.getByRole("img");
    await photo.scrollIntoViewIfNeeded();
    await expect
      .poll(
        () =>
          photo.evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
        {
          timeout: 20_000,
        },
      )
      .toBe(true);
  }
});

test("never wraps: cards sit on one line and the row scrolls sideways", async ({
  page,
}) => {
  const tops = await rail(page)
    .getByRole("listitem")
    .evaluateAll((items) =>
      items.map((item) => Math.round(item.getBoundingClientRect().top)),
    );
  expect(new Set(tops).size).toBe(1);
  const overflows = await rail(page).evaluate(
    (el) => el.scrollWidth > el.clientWidth,
  );
  expect(overflows).toBe(true);
});

test("the arrows scroll the row; the previous arrow is off at the start", async ({
  page,
}) => {
  const previous = page.getByRole("button", { name: "Previous team members" });
  const next = page.getByRole("button", { name: "More team members" });
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();

  await next.click();
  await expect.poll(() => scrollLeft(page)).toBeGreaterThan(100);
  await expect(previous).toBeEnabled();

  // Keep going until the end: the next arrow switches off there.
  for (let i = 0; i < 14; i++) {
    await settled(page);
    if (await next.isDisabled()) break;
    await next.click();
  }
  await expect(next).toBeDisabled();
  await previous.click();
  await expect(next).toBeEnabled();
});

test("can be scrolled with the keyboard once focused", async ({ page }) => {
  await rail(page).focus();
  await expect(rail(page)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => scrollLeft(page)).toBeGreaterThan(0);
});

test("can be dragged sideways with the mouse, and a drag doesn't count as a click", async ({
  page,
}) => {
  const box = (await rail(page).boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.7, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, y, { steps: 8 });
  await page.mouse.move(box.x + box.width * 0.3, y, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => scrollLeft(page)).toBeGreaterThan(50);
  await page.waitForTimeout(600);
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
});

test("scrolling past either end doesn't trigger the browser's back/forward swipe", async ({
  page,
}) => {
  await expect(rail(page)).toHaveCSS("overscroll-behavior-x", "contain");
});

test("the progress line follows the scroll without lagging behind", async ({
  page,
}) => {
  const thumb = rail(page).locator("xpath=preceding-sibling::div[1]//span");
  await expect(thumb).toHaveCSS("transition-duration", "0s");
});

test("clicking a member opens their entry on the Team page", async ({
  page,
}) => {
  await rail(page).getByRole("link", { name: "Antonio Cintra" }).click();
  await expect(page).toHaveURL(/\/en\/team#cintra$/);
  await expect(page.locator("#cintra")).toBeInViewport();
});

test("the View the team button opens the Team page", async ({ page }) => {
  await page.getByRole("link", { name: "View the team" }).click();
  await expect(page).toHaveURL(/\/en\/team$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "The team" }),
  ).toBeVisible();
});

test("works mirrored in Arabic: starts at the right and the arrows still go forward", async ({
  page,
}) => {
  await page.goto("/ar");
  const name = "أعضاء الفريق — مرّر جانبًا";
  await rail(page, name).scrollIntoViewIfNeeded();
  await expect(rail(page, name).getByRole("listitem").first()).toContainText(
    "كارل بيرك",
  );
  await expect(rail(page, name).getByRole("listitem").nth(3)).toContainText(
    "دوغ واتسون",
  );
  const next = page.getByRole("button", { name: "المزيد من الأعضاء" });
  await expect(
    page.getByRole("button", { name: "الأعضاء السابقون" }),
  ).toBeDisabled();
  await next.click();
  await expect.poll(() => scrollLeft(page, name)).toBeGreaterThan(100);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the arrows still work, jumping instead of gliding", async ({
    page,
  }) => {
    await page.goto("/en");
    await rail(page).scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "More team members" }).click();
    await expect.poll(() => scrollLeft(page)).toBeGreaterThan(100);
  });
});
