import { expect, test } from "@playwright/test";

// On the smallest phones (under 360px) the header shows the crest without the
// name, so search, the light/dark switch and the menu all fit beside it.
test.describe("on a 320px phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("the header shows the crest, search, the light/dark switch and the menu — no name", async ({
    page,
  }) => {
    await page.goto("/en/about");
    const bar = page.getByRole("banner");
    await expect(
      bar.getByRole("link", { name: "Al Leith Racing — home" }),
    ).toBeVisible();
    await expect(
      bar.getByText("Al Leith Racing", { exact: true }),
    ).toBeHidden();
    await expect(bar.getByRole("button", { name: "Search" })).toBeVisible();
    await expect(
      bar.getByRole("button", { name: "Toggle theme" }),
    ).toBeVisible();
    await expect(bar.getByRole("button", { name: "Menu" })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("search and the light/dark switch work from the header", async ({
    page,
  }) => {
    await page.goto("/en/about");
    const bar = page.getByRole("banner");
    await bar.getByRole("button", { name: "Search" }).click();
    await expect(
      page.getByRole("dialog", { name: "Search the site" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await bar.getByRole("button", { name: "Toggle theme" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("works in Arabic", async ({ page }) => {
    await page.goto("/ar/about");
    const bar = page.getByRole("banner");
    await expect(bar.getByRole("button", { name: "بحث" })).toBeVisible();
    await expect(bar.getByRole("button", { name: "القائمة" })).toBeVisible();
    await expect(
      bar.getByText("Al Leith Racing", { exact: true }),
    ).toBeHidden();
  });
});

test("from 360px up the name shows beside the crest", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/en/about");
  await expect(
    page.getByRole("banner").getByText("Al Leith Racing", { exact: true }),
  ).toBeVisible();
});

// The menu scrolls inside itself, so its last item (the language switch) can be
// reached on every phone, however short.
for (const size of [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
]) {
  for (const locale of ["en", "ar"]) {
    test(`the whole menu can be reached at ${size.width}×${size.height} (${locale})`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto(`/${locale}/about`);
      await page
        .getByRole("button", { name: locale === "en" ? "Menu" : "القائمة" })
        .click();
      const menu = page.getByRole("dialog");
      // The language switch (two radio-style choices) is the menu's last item.
      const last = menu.getByRole("radio", {
        name: locale === "en" ? "العربية" : "English",
      });
      // Once the menu has slid in, scroll it to its end: the last item sits fully on screen.
      await expect(async () => {
        await menu.evaluate((el) => (el.scrollTop = el.scrollHeight));
        const box = (await last.boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height).toBeLessThanOrEqual(size.height);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(size.width);
      }).toPass({ timeout: 5000 });
      // The close button never sits on top of the menu's title text.
      const close = (await menu
        .getByRole("button", {
          name: locale === "en" ? "Close menu" : "إغلاق القائمة",
        })
        .boundingBox())!;
      const title = await menu
        .getByRole("heading")
        .first()
        .evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const r = range.getBoundingClientRect();
          return { x: r.left, width: r.width };
        });
      const overlap =
        close.x < title.x + title.width && title.x < close.x + close.width;
      expect(overlap).toBe(false);
    });
  }
}
