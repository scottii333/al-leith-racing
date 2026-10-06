import { expect, type Page, test } from "@playwright/test";

const section = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Leith Jumping" }),
  });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("introduces Leith Jumping between the race calendar and the news", async ({
  page,
}) => {
  await page.goto("/en");
  const jumping = section(page);
  await expect(jumping).toHaveCount(1);
  await expect(jumping.getByText("Introducing")).toBeVisible();
  await expect(
    jumping.getByText(
      "A new name from Al Leith Racing. Its own page is on the way.",
    ),
  ).toBeVisible();
  await expect(jumping.getByText("Coming soon")).toBeVisible();

  const order = await page
    .locator("main > section")
    .evaluateAll((els) =>
      els.map((el) => el.querySelector("h2")?.textContent ?? ""),
    );
  const at = (name: string) => order.findIndex((h) => h.includes(name));
  expect(at("Upcoming races")).toBeLessThan(at("Leith Jumping"));
  expect(at("Leith Jumping")).toBeLessThan(at("Latest news"));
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

test("the fence illustration is hidden from assistive tech", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(section(page).locator("svg")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
});

test("works in Arabic", async ({ page }) => {
  await page.goto("/ar");
  const jumping = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Leith Jumping" }),
  });
  await expect(jumping.getByText("قريبًا", { exact: true })).toBeVisible();
  await expect(
    jumping.getByRole("button", { name: "عرض Leith Jumping" }),
  ).toBeVisible();
});

test("turns old-money white in dark mode", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.goto("/en");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(section(page)).toHaveCSS(
    "background-color",
    "rgb(253, 251, 246)",
  );
});
