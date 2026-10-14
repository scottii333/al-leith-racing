import { expect, test } from "@playwright/test";

test("shows the story, both horse photos, and the four stats", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "A Libyan stable, from Libya to the UAE, the UK and France.",
    }),
  ).toBeVisible();
  await expect(page.getByText("About Al Leith Racing")).toBeVisible();
  const about = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: /A Libyan stable/ }),
  });
  await expect(
    about.getByRole("img", { name: /trophy plates at the presentation/ }),
  ).toBeVisible();
  await expect(
    about.getByRole("img", { name: /chestnut racehorse and its jockey/ }),
  ).toBeVisible();

  const stats = about.getByRole("term");
  await expect(stats).toHaveText([
    "Countries",
    "Horses",
    "Wins",
    "Group 1 win",
  ]);
  await expect(about.getByText(/Libyan-owned racing stable/)).toBeVisible();
  await expect(about.getByText(/Dr Ahmed Saleh Ali Al Ansari/)).toBeVisible();
  await expect(about.getByText(/\[Placeholder\]/)).toHaveCount(0);
});

test("the Our story button opens the About page", async ({ page }) => {
  await page.goto("/en");
  await page
    .getByRole("link", { name: "Our story", exact: true })
    .last()
    .click();
  await expect(page).toHaveURL(/\/en\/about$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "About Al Leith Racing" }),
  ).toBeVisible();
});

test("shows translated content in Arabic", async ({ page }) => {
  await page.goto("/ar");
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "إسطبل ليبي، من ليبيا إلى الإمارات والمملكة المتحدة وفرنسا.",
    }),
  ).toBeVisible();
  await expect(
    page
      .locator("section")
      .filter({
        has: page.getByRole("heading", { level: 2, name: /إسطبل ليبي/ }),
      })
      .getByRole("term")
      .first(),
  ).toHaveText("دول");
});

const opacityOf = (page: import("@playwright/test").Page) =>
  page
    .getByRole("heading", { level: 2, name: /A Libyan stable/ })
    .evaluate((el) => Number(getComputedStyle(el.parentElement!).opacity));

test("fades in when scrolled into view", async ({ page }) => {
  await page.goto("/en");
  await expect.poll(() => opacityOf(page), { timeout: 10_000 }).toBe(0);
  await page
    .getByRole("heading", { level: 2, name: /A Libyan stable/ })
    .scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await expect.poll(() => opacityOf(page), { timeout: 10_000 }).toBe(1);
});

test("the numbers count up from 0 when they scroll into view", async ({
  page,
}) => {
  await page.goto("/en");
  const horses = page
    .getByRole("definition")
    .filter({ hasText: /^\d+\+?$/ })
    .nth(1);
  await expect.poll(() => horses.textContent(), { timeout: 10_000 }).toBe("0+");
  await horses.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  await expect
    .poll(() => horses.textContent(), { timeout: 10_000 })
    .toBe("101+");
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the numbers show their final values right away", async ({ page }) => {
    await page.goto("/en");
    await expect(
      page.getByRole("definition").filter({ hasText: /^\d+\+?$/ }),
    ).toHaveText(["4", "101+", "23", "1"]);
  });

  test("is shown right away", async ({ page }) => {
    await page.goto("/en");
    expect(await opacityOf(page)).toBe(1);
  });
});

test("the team cards link to each person on the Team page", async ({
  page,
}) => {
  await page.goto("/en");
  const team = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Meet the team" }),
  });
  await team.getByRole("link", { name: "Antonio Cintra" }).click();
  await expect(page).toHaveURL(/\/en\/team#cintra$/);
});
