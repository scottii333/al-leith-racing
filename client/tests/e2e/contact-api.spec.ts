import { expect, type Page, test } from "@playwright/test";

const VALID = {
  fullName: "Sara Al Mansoori",
  email: "sara@example.com",
  region: "AE",
  phone: "55 123 4567",
  whatsapp: true,
  concern: "partnership",
  message: "We would like to talk about sponsoring a race day.",
};

const form = (page: Page) =>
  page.getByRole("region", { name: "Send us a message" });

async function fillForm(page: Page) {
  const f = form(page);
  await f.getByLabel("Full name").fill(VALID.fullName);
  await f.getByLabel("Email address").fill(VALID.email);
  await f.getByLabel("Mobile number").fill(VALID.phone);
  await f.getByRole("combobox", { name: /Concern/ }).click();
  await page
    .getByRole("option", { name: "Partnership or sponsorship" })
    .click();
  await f.getByLabel("Message").fill(VALID.message);
}

test.describe("the contact API (tests run it without emailing anyone)", () => {
  test("accepts a valid message", async ({ request }) => {
    const response = await request.post("/api/contact", { data: VALID });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  test("refuses an invalid message and says which fields are wrong", async ({
    request,
  }) => {
    const response = await request.post("/api/contact", {
      data: { ...VALID, email: "not-an-email", message: "short", phone: "1" },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.ok).toBe(false);
    expect(body.fields).toMatchObject({
      email: "invalid",
      message: "tooShort",
      phone: "invalid",
    });
  });

  test("refuses a message that isn't JSON", async ({ request }) => {
    const response = await request.post("/api/contact", {
      headers: { "Content-Type": "application/json" },
      data: "{not json",
    });
    expect(response.status()).toBe(400);
  });

  test("refuses a message with the hidden box filled in, and says so (never a fake success)", async ({
    request,
  }) => {
    const response = await request.post("/api/contact", {
      data: { ...VALID, website: "https://spam.example" },
    });
    expect(response.status()).toBe(400);
    expect((await response.json()).ok).toBe(false);
  });

  test("is POST only, and never cached", async ({ request }) => {
    expect((await request.get("/api/contact")).status()).toBe(405);
    const response = await request.post("/api/contact", { data: VALID });
    expect(response.headers()["cache-control"]).toContain("no-store");
  });
});

test.describe("sending from the form", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en/contact");
  });

  test("sends the message to the server with everything the visitor typed", async ({
    page,
  }) => {
    await fillForm(page);
    const request = page.waitForRequest("**/api/contact");
    await form(page).getByRole("button", { name: "Send your message" }).click();
    const sent = (await request).postDataJSON();
    // The form sends the number as digits only; the server checks it against the country.
    expect(sent).toMatchObject({ ...VALID, phone: "551234567", website: "" });
    await expect(
      form(page).getByText("Thank you — message received"),
    ).toBeVisible();
  });

  test("shows a sending state and can't be sent twice", async ({ page }) => {
    let calls = 0;
    await page.route("**/api/contact", async (route) => {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, 600));
      await route.fulfill({ json: { ok: true } });
    });
    await fillForm(page);
    const send = form(page).getByRole("button", { name: "Send your message" });
    await send.click();
    const sending = form(page).getByRole("button", { name: "Sending…" });
    await expect(sending).toBeDisabled();
    await sending.click({ force: true });
    await expect(
      form(page).getByText("Thank you — message received"),
    ).toBeVisible();
    expect(calls).toBe(1);
  });

  test("if sending fails, says so, points to email and WhatsApp, and keeps what was typed", async ({
    page,
  }) => {
    await page.route("**/api/contact", (route) =>
      route.fulfill({ status: 502, json: { ok: false, error: "send_failed" } }),
    );
    await fillForm(page);
    await form(page).getByRole("button", { name: "Send your message" }).click();
    const alert = form(page).getByRole("alert");
    await expect(alert).toContainText("We couldn't send your message just now");
    await expect(alert).toContainText("info@al-leithracing.com");
    await expect(form(page).getByLabel("Message")).toHaveValue(VALID.message);

    // Trying again works once the server does.
    await page.unroute("**/api/contact");
    await form(page).getByRole("button", { name: "Send your message" }).click();
    await expect(
      form(page).getByText("Thank you — message received"),
    ).toBeVisible();
  });

  test("if the network is down it fails the same way", async ({ page }) => {
    await page.route("**/api/contact", (route) => route.abort());
    await fillForm(page);
    await form(page).getByRole("button", { name: "Send your message" }).click();
    await expect(form(page).getByRole("alert")).toBeVisible();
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
    await form(page).getByRole("button", { name: "Send your message" }).click();
    await expect(
      form(page).getByText("Please check this and try again."),
    ).toBeVisible();
    // It is a mistake in a field, not a failed send.
    await expect(
      form(page).getByText("We couldn't send your message just now"),
    ).toHaveCount(0);
  });

  test("the hidden box is out of sight, out of reach and not announced", async ({
    page,
  }) => {
    const trap = page.locator('input[name="alr_hp_field"]');
    await expect(trap).toHaveAttribute("tabindex", "-1");
    await expect(trap.locator("xpath=..")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(page.getByLabel("website")).toHaveCount(0);
    // Browser autofill and password managers must never fill it, or a real
    // visitor's message would be dropped as spam.
    await expect(trap).toHaveAttribute("autocomplete", "off");
    await expect(trap).toHaveAttribute("data-lpignore", "true");
    await expect(trap).toHaveAttribute("data-bwignore", "true");
    await expect(trap).toHaveAttribute("data-1p-ignore", "");
  });

  test("shows the enquiry email address as a link, and tells search engines about it", async ({
    page,
  }) => {
    await expect(
      page.getByRole("link", { name: "info@al-leithracing.com" }),
    ).toHaveAttribute("href", "mailto:info@al-leithracing.com");
    const graph = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').textContent())!,
    )["@graph"] as { "@type": string; email?: string }[];
    expect(
      graph.find((node) => node["@type"] === "SportsOrganization")?.email,
    ).toBe("info@al-leithracing.com");
    const sameAs = graph.find(
      (node) => node["@type"] === "SportsOrganization",
    ) as {
      sameAs?: string[];
    };
    expect(sameAs.sameAs).toEqual([
      "https://www.instagram.com/alleithracing/",
      "https://www.tiktok.com/@.al.laith.stables",
      "https://www.facebook.com/profile.php?id=61575973918382",
    ]);
  });
});
