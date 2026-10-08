import { expect, type Page, test } from "@playwright/test";

const section = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", {
      level: 2,
      name: /Upcoming races|السباقات القادمة/,
    }),
  });

const dateCards = (page: Page) =>
  section(page).getByRole("list").first().getByRole("button");

test("shows a strip of the upcoming race days, soonest first, with the day's best class", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(
    section(page).getByText(
      "The next race days in the UAE. Pick a day to see its races.",
    ),
  ).toBeVisible();
  const cards = dateCards(page);
  await expect(cards).toHaveCount(7);
  await expect(cards.first()).toContainText("Abu Dhabi");
  await expect(cards.first()).toContainText("Thu 12 Nov");
  await expect(cards.first()).toContainText("Group 3");
  await expect(cards.nth(5)).toContainText("Sat 12 Dec");
  await expect(cards.nth(5)).toContainText("Group 1");
  await expect(cards.last()).toContainText("Fri 18 Dec");
});

test("each race day lists its races with breed, class, age, distance, surface and prize", async ({
  page,
}) => {
  await page.goto("/en");
  const races = section(page);
  await expect(races.getByText("3 race days")).toBeVisible();
  const day = races.locator("#calendar-run-abudhabi-2026-11-12");
  await expect(
    day.getByRole("heading", { level: 3, name: "Abu Dhabi Turf Club" }),
  ).toBeVisible();
  await expect(day).toContainText("Thursday 12 November 2026");
  await expect(day).toContainText("Raceday information");
  await expect(day).toContainText("HH The President Cup Prep");
  await expect(day).toContainText(
    "Purebred Arabian • Group 3 • For 4YO+ • 2,200m • Turf • AED 111,000",
  );
  const meydan = races.locator("#calendar-run-meydan-2026-11-20");
  await expect(meydan).toContainText("The Dubai Creek Mile");
  await expect(meydan).toContainText(
    "Thoroughbred • Listed • For 3YO+ • 1,600m • Dirt • AED 500,000",
  );
});

test('each race day\'s "Raceday information" opens the Emirates Racing season calendar in a new tab', async ({
  page,
}) => {
  await page.goto("/en");
  const link = section(page)
    .locator("#calendar-run-abudhabi-2026-11-12")
    .getByRole("link", { name: "Raceday information" });
  await expect(link).toHaveAttribute(
    "href",
    "https://emiratesracing.com/season-calendar/current-season?racecourse=&major-races=1#filters",
  );
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
});

test("the arrows change month, and unnamed races show their number", async ({
  page,
}) => {
  await page.goto("/en");
  const races = section(page);
  await expect(
    races.getByRole("button", { name: "Previous month" }),
  ).toBeDisabled();
  await races.getByRole("button", { name: "Next month" }).click();
  await expect(races.getByText("December 2026").first()).toBeVisible();
  await expect(races.getByText("4 race days")).toBeVisible();
  await expect(
    races.getByRole("button", { name: "Next month" }),
  ).toBeDisabled();
  const meydan = races.locator("#calendar-run-meydan-2026-12-04");
  await expect(meydan.locator("li")).toHaveCount(7);
  await expect(meydan).toContainText("Race 2");
  await expect(meydan).toContainText(
    "Thoroughbred • Maiden • For NH 2YO, SH 3YO • 1,200m • Dirt • AED 165,000",
  );
  await expect(meydan).toContainText("Handicap (85-105)");
  await expect(
    races.locator("#calendar-run-abudhabi-2026-12-12"),
  ).toContainText(
    "Purebred Arabian • Group 1 • For 4YO+ • 2,200m • Turf • AED 8,000,000",
  );
});

test("picking a date card opens its month and highlights that race day", async ({
  page,
}) => {
  await page.goto("/en");
  const url = page.url();
  const card = dateCards(page).filter({ hasText: "Fri 18 Dec" });
  await card.click();
  await expect(card).toHaveAttribute("aria-pressed", "true");
  await expect(section(page).getByText("December 2026").first()).toBeVisible();
  const row = section(page)
    .locator("li[data-selected]")
    .filter({ has: page.locator("#calendar-run-meydan-2026-12-18") });
  await expect(row).toHaveAttribute("data-selected", "true");
  await expect(row).toContainText("Al Maktoum Challenge R1");
  await expect(
    page.locator("#calendar-run-meydan-2026-12-18"),
  ).toBeInViewport();
  expect(page.url()).toBe(url);
});

test("clicking a day in the season grid highlights that race day without leaving", async ({
  page,
}) => {
  await page.goto("/en");
  const races = section(page);
  const url = page.url();
  const day = races.getByRole("button", { name: /^20 — Meydan, 2 races/ });
  const row = races
    .locator("li[data-selected]")
    .filter({ hasText: "The Dubai Creek Mile" });
  await expect(row).toHaveAttribute("data-selected", "false");
  await day.click();
  await expect(day).toHaveAttribute("aria-pressed", "true");
  await expect(row).toHaveAttribute("data-selected", "true");
  expect(page.url()).toBe(url);
});

test("the only way out of the section is the Emirates Racing link on each race day; the header button opens the Calendar page", async ({
  page,
}) => {
  await page.goto("/en");
  const links = section(page).getByRole("link");
  const hrefs = await links.evaluateAll((els) =>
    els.map((el) => el.getAttribute("href")),
  );
  expect(hrefs[0]).toBe("/en/calendar");
  for (const href of hrefs.slice(1)) {
    expect(href).toMatch(/^https:\/\/emiratesracing\.com\//);
  }
  await links.first().click();
  await expect(page).toHaveURL(/\/en\/calendar$/);
});

test("shows the owner's photos from Meydan and Abu Dhabi", async ({ page }) => {
  await page.goto("/en");
  await expect(
    section(page).getByRole("img", { name: /Vercors .* at Meydan/ }),
  ).toBeAttached();
  await expect(
    section(page).getByRole("img", { name: /Al Laith .* Abu Dhabi/ }),
  ).toBeAttached();
});

test("the legend lists the five UAE racecourses and both race types", async ({
  page,
}) => {
  await page.goto("/en");
  const legend = section(page).getByRole("list").last();
  await expect(legend.getByRole("listitem")).toHaveText([
    "Meydan",
    "Jebel Ali",
    "Abu Dhabi",
    "Al Ain",
    "Sharjah",
    "Major race",
    "Trial race",
  ]);
});

test("shows translated content in Arabic", async ({ page }) => {
  await page.goto("/ar");
  const races = section(page);
  await expect(
    page.getByRole("heading", { level: 2, name: "السباقات القادمة" }),
  ).toBeVisible();
  await expect(races.getByText("تقويم الموسم")).toBeVisible();
  await expect(races.getByText("معلومات يوم السباق").first()).toBeVisible();
  const day = races.locator("#calendar-run-abudhabi-2026-11-12");
  await expect(day).toContainText("HH The President Cup Prep");
  await expect(day).toContainText("خيل عربية أصيلة • المجموعة الثالثة");
  await expect(day).toContainText("درهم");
});
