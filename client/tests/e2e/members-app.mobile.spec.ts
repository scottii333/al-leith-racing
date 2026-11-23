import { expect, test } from "@playwright/test";

const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3100);
const APP = `http://app.localhost:${PORT}`;

test("on a phone, the phones come first and every control is thumb-sized", async ({
  page,
}) => {
  await page.goto(`${APP}/en`);

  const stage = page.getByRole("group", { name: "Screen in front" });
  const heading = page.getByRole("heading", { level: 1 });
  const stageBox = await stage.boundingBox();
  const headingBox = await heading.boundingBox();
  expect(stageBox && headingBox && stageBox.y < headingBox.y).toBe(true);

  for (const name of ["Updates", "Races", "Wins"]) {
    const box = await stage.getByRole("button", { name }).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
  for (const name of ["Contact", "العربية"]) {
    const box = await page.getByRole("link", { name }).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
