import { expect, test } from "@playwright/test";

for (const path of ["/en", "/ar", "/en/about"]) {
  test(`every visible link and button shows a pointer cursor on ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    const offenders = await page.evaluate(() =>
      [...document.querySelectorAll("a[href], button:not(:disabled)")]
        .filter((el) => el.getBoundingClientRect().width > 0)
        .filter((el) => getComputedStyle(el).cursor !== "pointer")
        .map(
          (el) =>
            `${el.tagName} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim()}"`,
        ),
    );
    expect(offenders).toEqual([]);
  });
}

test("language dropdown options show a pointer cursor", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("combobox", { name: "Language" }).click();
  const options = page.getByRole("option");
  await expect(options).toHaveCount(2);
  for (const option of await options.all()) {
    await expect(option).toHaveCSS("cursor", "pointer");
  }
});
