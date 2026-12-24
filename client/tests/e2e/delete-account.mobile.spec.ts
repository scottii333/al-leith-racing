import { expect, test } from "@playwright/test";

for (const { path, jump, name, email, send, sent } of [
  {
    path: "/en/delete-account",
    jump: "Cannot open the app? Go to the form",
    name: "Full name",
    email: "Email address of the account",
    send: "Send the request",
    sent: "Request sent",
  },
  {
    path: "/ar/delete-account",
    jump: "لا تستطيع فتح التطبيق؟ انتقل إلى النموذج",
    name: "الاسم الكامل",
    email: "البريد الإلكتروني للحساب",
    send: "أرسل الطلب",
    sent: "أُرسل الطلب",
  },
]) {
  test(`on a phone the page fits, its link jumps to the form, and the thank-you is in view (${path})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/api/contact", (route) =>
      route.fulfill({ json: { ok: true } }),
    );
    await page.goto(path);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);

    const link = page.getByRole("link", { name: jump });
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await link.click();
    await expect(page.getByLabel(name)).toBeInViewport();

    await page.getByLabel(name).fill("Sara Al Mansoori");
    await page.getByLabel(email).fill("sara@example.com");
    const button = page.getByRole("button", { name: send });
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await button.click();
    await expect(page.getByRole("heading", { name: sent })).toBeInViewport();
  });
}
