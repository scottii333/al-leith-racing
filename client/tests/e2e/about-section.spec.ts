import { expect, test } from "@playwright/test";

test("shows the story, and both horse photos", async ({ page }) => {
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

  await expect(about.getByRole("term")).toHaveCount(0);
  await expect(
    about.getByText(
      "A global presence, with horse racing across the world and countless victories in different countries!",
    ),
  ).toBeVisible();
  await expect(about.getByText(/Libyan-owned racing stable/)).toBeVisible();
  // The story's horse and stable counts match the totals the About page counts from the saved lists.
  await expect(about).toContainText("at least 103 horses at 14 stables");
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
      .getByText(
        "حضور عالمي، وسباقات خيل في أنحاء العالم، وانتصارات لا تُحصى في بلدان مختلفة!",
      ),
  ).toBeVisible();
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

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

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
