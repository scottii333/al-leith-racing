import { expect, test } from "@playwright/test";

test("a floating WhatsApp button is on every page", async ({ page }) => {
  for (const path of ["/en", "/en/about"]) {
    await page.goto(path);
    await expect(
      page.getByRole("button", { name: "Chat with us on WhatsApp" }),
    ).toBeVisible();
  }
});

test("opens a themed confirmation dialog, not a browser alert", async ({
  page,
}) => {
  let nativeDialogs = 0;
  page.on("dialog", (dialog) => {
    nativeDialogs += 1;
    void dialog.dismiss();
  });

  await page.goto("/en");
  await page.getByRole("button", { name: "Chat with us on WhatsApp" }).click();

  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("heading", { name: "Chat on WhatsApp?" }),
  ).toBeVisible();
  await expect(dialog).toContainText("+971 55 734 7459");
  expect(nativeDialogs).toBe(0);
});

test("Open WhatsApp links to the right number", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("button", { name: "Chat with us on WhatsApp" }).click();
  const open = page
    .getByRole("alertdialog")
    .getByRole("link", { name: "Open WhatsApp" });
  await expect(open).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/971557347459\?text=/,
  );
  await expect(open).toHaveAttribute("target", "_blank");
  await expect(open).toHaveAttribute("rel", /noopener/);
});

test("Cancel closes the dialog and styles itself in translucent red", async ({
  page,
}) => {
  await page.goto("/en");
  await page.getByRole("button", { name: "Chat with us on WhatsApp" }).click();
  const cancel = page.getByRole("button", { name: "Cancel" });
  await expect(cancel).toBeVisible();

  const background = await cancel.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  const alpha = Number(background.match(/\/\s*([\d.]+)|,\s*([\d.]+)\)$/)?.slice(1).find(Boolean));
  expect(alpha).toBeGreaterThan(0);
  expect(alpha).toBeLessThan(0.5);

  await cancel.click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
});

test("Escape also closes it", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("button", { name: "Chat with us on WhatsApp" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("alertdialog")).toBeHidden();
});

test("is translated in Arabic and sits on the opposite side", async ({
  page,
}) => {
  await page.goto("/ar");
  const button = page.getByRole("button", { name: "تواصل معنا عبر واتساب" });
  await expect(button).toBeVisible();
  const box = await button.boundingBox();
  expect(box!.x).toBeLessThan(200);

  await button.click();
  await expect(
    page.getByRole("alertdialog").getByRole("heading", {
      name: "المحادثة عبر واتساب؟",
    }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "إلغاء" })).toBeVisible();
});
