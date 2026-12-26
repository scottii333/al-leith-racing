import { expect, type Page, test } from "@playwright/test";

const REQUEST = {
  fullName: "Sara Al Mansoori",
  email: "sara@example.com",
  message: "I no longer have the phone I used.",
};

const form = (page: Page) =>
  page.getByRole("region", { name: "Ask us to delete it" });
const send = (page: Page) =>
  form(page).getByRole("button", { name: "Send the request" });

async function fillForm(page: Page) {
  const f = form(page);
  await f.getByLabel("Full name").fill(REQUEST.fullName);
  await f.getByLabel("Email address of the account").fill(REQUEST.email);
  await f.getByLabel("Note (optional)").fill(REQUEST.message);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test.describe("what the page says", () => {
  test("names the app, and says how to delete in it, what goes, what stays and for how long", async ({
    page,
  }) => {
    await page.goto("/en/delete-account");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Delete your Al Leith Racing account",
      }),
    ).toBeVisible();

    const inApp = page.getByRole("region", {
      name: "In the app: the quickest way",
    });
    await expect(inApp.getByRole("listitem")).toHaveCount(3);
    await expect(inApp).toContainText("tap Delete account");
    await expect(inApp).toContainText("This cannot be undone.");

    const goes = page.getByRole("region", { name: "What is deleted" });
    await expect(goes.getByRole("listitem")).toHaveCount(5);
    await expect(goes).toContainText("your email address");
    await expect(goes).toContainText("the replies to your comments");

    const stays = page.getByRole("region", { name: "What stays, and why" });
    for (const fact of [
      "The horses on the public pages, wins, results, race days and the Team page.",
      "They hold no name or email address.",
      "14 days",
      "are kept no longer than 14 days",
      "They are deleted automatically within 30 days.",
      "90 days",
      "Update check information",
      "A deleted account cannot be brought back.",
    ]) {
      await expect(stays).toContainText(fact);
    }
    // Nothing is deleted by hand any more, and the app sends no crash or speed numbers.
    await expect(page.getByRole("main")).not.toContainText(
      /not yet deleted automatically|crash and speed/i,
    );
    // The form is in view beside the text, so the jump link is for small screens only.
    await expect(send(page)).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Cannot open the app? Go to the form" }),
    ).toBeHidden();
  });

  test("describes itself to search engines", async ({ page }) => {
    await page.goto("/en/delete-account");
    await expect(page).toHaveTitle("Delete your Al Leith Racing account");
    const graph = JSON.parse(
      (await page
        .locator('script[type="application/ld+json"]')
        .first()
        .textContent())!,
    )["@graph"] as { "@type": string; url?: string }[];
    expect(graph.map((node) => node["@type"])).toEqual([
      "WebPage",
      "SportsOrganization",
      "BreadcrumbList",
    ]);
    expect(graph[0].url).toMatch(/\/en\/delete-account$/);
  });

  test("opens from the footer", async ({ page }) => {
    await page.goto("/en");
    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Delete your account" })
      .click();
    await expect(page).toHaveURL(/\/en\/delete-account$/);
    await expect(form(page)).toBeVisible();
  });
});

test.describe("the request form", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en/delete-account");
  });

  test("an empty form shows what is missing, never asks for the note, and focuses the first field", async ({
    page,
  }) => {
    const f = form(page);
    let posted = false;
    page.on("request", (request) => {
      if (request.url().endsWith("/api/contact")) posted = true;
    });
    await send(page).click();
    await expect(f.getByText("This field is required.")).toHaveCount(2);
    const name = f.getByLabel("Full name");
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toHaveAccessibleDescription("This field is required.");
    await expect(f.getByLabel("Note (optional)")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );

    await name.fill(REQUEST.fullName);
    await expect(f.getByText("This field is required.")).toHaveCount(1);
    expect(posted).toBe(false);
  });

  test("an email that is not an email is refused before anything is sent", async ({
    page,
  }) => {
    const f = form(page);
    await fillForm(page);
    await f.getByLabel("Email address of the account").fill("not-an-email");
    await send(page).click();
    await expect(f.getByText("Please check this and try again.")).toBeVisible();
    await expect(f.getByLabel("Email address of the account")).toBeFocused();
  });

  test("tells people never to send a password, and has no password box", async ({
    page,
  }) => {
    await expect(
      form(page).getByLabel("Note (optional)"),
    ).toHaveAccessibleDescription("Never send us your password.");
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });

  test("gives the email address to people who cannot use the form", async ({
    page,
  }) => {
    await expect(
      form(page).getByRole("link", { name: "info@al-leithracing.com" }),
    ).toHaveAttribute("href", "mailto:info@al-leithracing.com");
  });

  test("sends the request, and the thank-you never says whether the account exists", async ({
    page,
  }) => {
    let sent: Record<string, unknown> = {};
    await page.route("**/api/contact", async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ json: { ok: true } });
    });
    await fillForm(page);
    await send(page).click();

    const thanks = form(page).getByRole("status");
    await expect(thanks).toBeFocused();
    await expect(
      thanks.getByRole("heading", { name: "Request sent" }),
    ).toBeVisible();
    await expect(thanks).toContainText(
      "If this email address belongs to an account",
    );
    await expect(thanks).toContainText("Nothing is deleted before you answer.");
    await expect(send(page)).toHaveCount(0);
    expect(sent).toMatchObject({
      ...REQUEST,
      kind: "account-deletion",
      website: "",
    });
  });

  test("shows a sending state and can't be sent twice", async ({ page }) => {
    let calls = 0;
    await page.route("**/api/contact", async (route) => {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, 600));
      await route.fulfill({ json: { ok: true } });
    });
    await fillForm(page);
    await send(page).click();
    const sending = form(page).getByRole("button", { name: "Sending…" });
    await expect(sending).toBeDisabled();
    await sending.click({ force: true });
    await expect(form(page).getByText("Request sent")).toBeVisible();
    expect(calls).toBe(1);
  });

  test("if sending fails, says so, points to the email address and keeps what was typed", async ({
    page,
  }) => {
    await page.route("**/api/contact", (route) =>
      route.fulfill({ status: 502, json: { ok: false, error: "send_failed" } }),
    );
    await fillForm(page);
    await send(page).click();
    const alert = form(page).getByRole("alert");
    await expect(alert).toContainText("We couldn't send your request just now");
    await expect(alert).toContainText("info@al-leithracing.com");
    await expect(
      form(page).getByLabel("Email address of the account"),
    ).toHaveValue(REQUEST.email);

    // Trying again works once the server does (the test server never emails anyone).
    await page.unroute("**/api/contact");
    await send(page).click();
    await expect(form(page).getByText("Request sent")).toBeVisible();
  });

  test("a mistake only the server finds is shown on its field", async ({
    page,
  }) => {
    await page.route("**/api/contact", (route) =>
      route.fulfill({
        status: 400,
        json: { ok: false, error: "invalid", fields: { email: "invalid" } },
      }),
    );
    await fillForm(page);
    await send(page).click();
    await expect(
      form(page).getByLabel("Email address of the account"),
    ).toHaveAccessibleDescription("Please check this and try again.");
    await expect(
      form(page).getByText("We couldn't send your request just now"),
    ).toHaveCount(0);
  });

  test("works with the keyboard alone, in the order it is read", async ({
    page,
  }) => {
    await page.route("**/api/contact", (route) =>
      route.fulfill({ json: { ok: true } }),
    );
    const f = form(page);
    await f.getByLabel("Full name").focus();
    await page.keyboard.type(REQUEST.fullName);
    await page.keyboard.press("Tab");
    await expect(f.getByLabel("Email address of the account")).toBeFocused();
    await page.keyboard.type(REQUEST.email);
    await page.keyboard.press("Tab");
    await expect(f.getByLabel("Note (optional)")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(f.getByRole("link", { name: "Privacy Policy" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(send(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(f.getByRole("status")).toBeFocused();
  });
});

test("sent before the page's code has loaded, nothing typed ends up in the address", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/en/delete-account");
  await fillForm(page);
  await send(page).click();
  await expect(form(page).getByLabel("Full name")).toHaveValue("");
  expect(new URL(page.url()).search).toBe("");
  await context.close();
});

test.describe("in Arabic", () => {
  const arabicForm = (page: Page) =>
    page.getByRole("region", { name: "اطلب منا حذفه" });

  test.beforeEach(async ({ page }) => {
    await page.goto("/ar/delete-account");
  });

  test("the page is translated and mirrored, with the form on the left", async ({
    page,
  }) => {
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toHaveText("حذف حسابك في Al Leith Racing");
    for (const name of [
      "من التطبيق: الطريقة الأسرع",
      "ما الذي يُحذف",
      "ما الذي يبقى، ولماذا",
    ]) {
      await expect(page.getByRole("region", { name })).toBeVisible();
    }
    const text = (await page
      .getByRole("region", { name: "من التطبيق: الطريقة الأسرع" })
      .boundingBox())!;
    const box = (await arabicForm(page).boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(text.x);
  });

  test("mistakes and the thank-you are in Arabic", async ({ page }) => {
    await page.route("**/api/contact", (route) =>
      route.fulfill({ json: { ok: true } }),
    );
    const f = arabicForm(page);
    const submit = f.getByRole("button", { name: "أرسل الطلب" });
    await submit.click();
    await expect(f.getByText("هذا الحقل مطلوب.")).toHaveCount(2);

    await f.getByLabel("الاسم الكامل").fill("سارة المنصوري");
    const email = f.getByLabel("البريد الإلكتروني للحساب");
    await email.fill(REQUEST.email);
    // An email address reads left to right on an Arabic page too.
    await expect(email).toHaveAttribute("dir", "ltr");
    await submit.click();
    await expect(f.getByRole("status")).toContainText("أُرسل الطلب");
    await expect(f.getByRole("status")).toContainText(
      "ولن يُحذف شيء قبل أن تجيب.",
    );
  });
});
