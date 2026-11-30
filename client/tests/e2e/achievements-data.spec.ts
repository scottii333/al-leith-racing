import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { ACHIEVEMENTS } from "../../src/lib/achievements";

const messages = (locale: "en" | "ar") =>
  JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")).achievements;

test("every win has its words in English and Arabic, and a described photo", () => {
  for (const locale of ["en", "ar"] as const) {
    const { items, photos } = messages(locale);
    for (const win of ACHIEVEMENTS) {
      for (const field of ["category", "race", "venue", "detail"]) {
        expect(
          items[win.key]?.[field],
          `${locale} ${win.key}.${field}`,
        ).toBeTruthy();
      }
      expect(photos[win.photo], `${locale} photos.${win.photo}`).toBeTruthy();
      if (win.newsPhoto) {
        expect(
          photos[win.newsPhoto],
          `${locale} photos.${win.newsPhoto}`,
        ).toBeTruthy();
      }
    }
  }
});

test("wins are listed oldest first, with real dates and at least one source each", () => {
  const dates = ACHIEVEMENTS.map((win) => win.isoDate);
  expect([...dates].sort()).toEqual(dates);
  for (const win of ACHIEVEMENTS) {
    expect(win.isoDate).toMatch(/^\d{4}-\d{2}(-\d{2})?$/);
    expect(Number.isNaN(new Date(win.isoDate).getTime())).toBe(false);
    expect(win.sources.length).toBeGreaterThan(0);
  }
});

test("trainers on each win are real Team members", () => {
  const team = JSON.parse(readFileSync("messages/en.json", "utf8")).team
    .members;
  for (const win of ACHIEVEMENTS) {
    for (const key of win.trainers)
      expect(team[key], `${win.key} → ${key}`).toBeTruthy();
  }
});
