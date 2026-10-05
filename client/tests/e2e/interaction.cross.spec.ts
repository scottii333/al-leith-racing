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

test("the language button shows a pointer cursor", async ({ page }) => {
  await page.goto("/en");
  await expect(
    page.getByRole("banner").getByRole("link", { name: "العربية" }),
  ).toHaveCSS("cursor", "pointer");
});
