import { expect, test } from "@playwright/test";

// The two photos beside "Upcoming races" stay inside their own box at every
// width, so they never cover the date cards below (homepage and Calendar page).
for (const path of ["/en", "/en/calendar"]) {
  for (const width of [320, 390, 600, 768, 900, 1024, 1440]) {
    test(`${path}: the calendar photos stay above the date cards at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const section = page.locator("section").filter({
        has: page.getByRole("heading", { level: 2, name: "Upcoming races" }),
      });
      const photos = section.getByRole("img");
      await expect(photos).toHaveCount(2);
      const lowestPhoto = Math.max(
        ...(await photos.evaluateAll((imgs) =>
          imgs.map((img) => img.parentElement!.getBoundingClientRect().bottom),
        )),
      );
      const cardsTop = await section
        .getByRole("list")
        .first()
        .evaluate((el) => el.getBoundingClientRect().top);
      expect(lowestPhoto).toBeLessThanOrEqual(cardsTop);
    });
  }
}
