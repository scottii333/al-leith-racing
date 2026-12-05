import { expect, test } from "@playwright/test";

import { upcomingRaceDays } from "./upcoming-race-days";

const upcomingDays = upcomingRaceDays();

test.beforeEach(async ({ page }) => {
  await page.goto("/en/calendar");
});

test("has one h1 and a lead about the upcoming races", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "Race calendar" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      /Upcoming race days at Meydan, Jebel Ali, Abu Dhabi, Al Ain and Sharjah/,
    ),
  ).toBeVisible();
});

test("a marquee scrolls every upcoming race day with its racecourse", async ({
  page,
}) => {
  test.skip(upcomingDays.length === 0, "No upcoming race days left.");
  const marquee = page.getByRole("region", { name: "Race days" });
  await expect(
    marquee
      .getByText(`${upcomingDays[0].card} · ${upcomingDays[0].venue}`)
      .first(),
  ).toBeVisible();
  await expect(
    marquee.locator("ul").first().locator("li:not([aria-hidden])"),
  ).toHaveCount(upcomingDays.length);
});

test("has no season-at-a-glance strip", async ({ page }) => {
  await expect(
    page.getByRole("heading", { name: "The season at a glance" }),
  ).toHaveCount(0);
});

test("the past wins are one line that opens the Achievements page", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 2, name: "Previous events" }),
  ).toHaveCount(0);
  await expect(page.locator('li[id^="day-"]')).toHaveCount(0);
  const band = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Wins since July 2025" }),
  });
  await expect(band).toContainText("21");
  await expect(band).toContainText(
    "At 14 racecourses in the UAE, the UK, France and Morocco",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await band.getByRole("link", { name: "See every win" }).click();
  await expect(page).toHaveURL(/\/en\/achievements$/);
});

test("the upcoming races show one race day at a time", async ({ page }) => {
  test.skip(upcomingDays.length < 2, "Needs two upcoming race days.");
  const upcoming = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Upcoming races" }),
  });
  const days = upcoming.locator('article[id^="calendar-run-"]');
  await expect(days).toHaveCount(1);
  await expect(days).toContainText(upcomingDays[0].race);
  const chips = upcoming.getByRole("list").first().getByRole("button");
  await expect(chips.first()).toHaveAttribute("aria-pressed", "true");
  await chips.nth(1).click();
  await expect(days).toHaveCount(1);
  await expect(days).toContainText(upcomingDays[1].race);
  await expect(chips.nth(1)).toHaveAttribute("aria-pressed", "true");
});

test("shows the homepage's upcoming races calendar, then ends with the contact block", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 2, name: "Upcoming runs" }),
  ).toHaveCount(0);
  const upcoming = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Upcoming races" }),
  });
  await expect(upcoming).toHaveCount(1);
  const chips = upcoming.getByRole("list").first().getByRole("button");
  await expect(chips).toHaveCount(upcomingDays.length);
  if (upcomingDays.length > 0) {
    await expect(chips.first()).toContainText(upcomingDays[0].card);
  }
  await expect(
    upcoming.getByRole("button", { name: "Next month" }),
  ).toBeVisible();
  // No "View race calendar" link back to the page you're already on.
  await expect(
    upcoming.getByRole("link", { name: "View race calendar" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { level: 2, name: "Talk to the stable" }),
  ).toBeAttached();
});

test("describes only the upcoming races to search engines, never the past wins", async ({
  page,
}) => {
  await expect(page).toHaveTitle(
    "Race calendar: upcoming UAE races | Al Leith Racing",
  );
  const graph = JSON.parse(
    (await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent()) ?? "{}",
  )["@graph"];
  expect(graph[0]["@type"]).toBe("CollectionPage");
  expect(graph[1]["@type"]).toBe("BreadcrumbList");

  // The races on the page are built on the same day as the page, so none of
  // them has been run yet.
  const today = new Date().toISOString().slice(0, 10);
  const events = (graph[0].mainEntity?.itemListElement ?? []).map(
    (entry: { item: Record<string, unknown> }) => entry.item,
  );
  for (const event of events) {
    expect(event["@type"]).toBe("SportsEvent");
    expect(String(event.startDate) >= today).toBe(true);
    expect(event.endDate).toBe(event.startDate);
    expect(event.eventStatus).toBe("https://schema.org/EventScheduled");
    expect(
      (event.location as { address: { addressCountry: string } }).address
        .addressCountry,
    ).toBe("AE");
    // Google asks for a picture and an organiser: the owner's photo from the
    // racecourse, and the racecourse that holds the race day.
    expect(event.image).toMatch(/^https?:\/\/.+\.(jpe?g|png|webp)$/);
    expect(event.organizer).toEqual({
      "@type": "Organization",
      name: (event.location as { name: string }).name,
    });
    // The wins belong to the Achievements page: no horse is named here.
    expect(event.performer).toBeUndefined();
  }
  const names = events.map((event: { name: string }) => event.name);
  expect(names).not.toContain("Azizi Riviera");
});

test("works in Arabic, right to left", async ({ page }) => {
  await page.goto("/ar/calendar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", { level: 1, name: "تقويم السباقات" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "الانتصارات منذ يوليو 2025" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "السباقات القادمة" }),
  ).toBeVisible();
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("every race day and season mark is shown straight away", async ({
    page,
  }) => {
    await page.goto("/en/calendar");
    await expect(page.locator("main [data-reveal]")).toHaveCount(0);
  });
});
