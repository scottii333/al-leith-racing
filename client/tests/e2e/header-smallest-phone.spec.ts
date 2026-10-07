import { expect, test } from "@playwright/test";

// On the smallest phones (under 360px) the header has room only for the logo,
// the name and the menu; search and the light/dark switch move into the menu.
test.describe("on a 320px phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("the header shows only the logo, the name and the menu button", async ({
    page,
  }) => {
    await page.goto("/en/about");
    const bar = page.getByRole("banner");
    await expect(bar.getByRole("button", { name: "Menu" })).toBeVisible();
    await expect(bar.getByRole("button", { name: "Search" })).toBeHidden();
    await expect(
      bar.getByRole("button", { name: "Toggle theme" }),
    ).toBeHidden();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("search opens from the menu", async ({ page }) => {
    await page.goto("/en/about");
    await page.getByRole("button", { name: "Menu" }).click();
    const menu = page.getByRole("dialog", { name: "Menu" });
    await menu.getByRole("button", { name: "Search" }).click();
    await expect(
      page.getByRole("dialog", { name: "Search the site" }),
    ).toBeVisible();
    await page.getByRole("searchbox").fill("Vercors");
    await expect(page.locator("[data-search-result]").first()).toBeVisible();
  });

  test("the light/dark switch works from the menu and says which look it switches to", async ({
    page,
  }) => {
    await page.goto("/en/about");
    await page.getByRole("button", { name: "Menu" }).click();
    const menu = page.getByRole("dialog", { name: "Menu" });
    await menu.getByRole("button", { name: "Dark mode" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(
      page.getByRole("button", { name: "Light mode" }),
    ).toBeVisible();
  });

  test("works in Arabic", async ({ page }) => {
    await page.goto("/ar/about");
    await page.getByRole("button", { name: "القائمة" }).click();
    const menu = page.getByRole("dialog", { name: "القائمة" });
    await expect(menu.getByRole("button", { name: "بحث" })).toBeVisible();
    await expect(
      menu.getByRole("button", { name: "الوضع الداكن" }),
    ).toBeVisible();
  });
});

test.describe("from 360px up", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("search and the light/dark switch stay in the header, not in the menu", async ({
    page,
  }) => {
    await page.goto("/en/about");
    const bar = page.getByRole("banner");
    await expect(bar.getByRole("button", { name: "Search" })).toBeVisible();
    await expect(
      bar.getByRole("button", { name: "Toggle theme" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(
      page.getByRole("dialog", { name: "Menu" }).getByRole("button", {
        name: "Dark mode",
      }),
    ).toBeHidden();
  });
});
