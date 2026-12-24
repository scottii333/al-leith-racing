import { expect, test } from "@playwright/test";

import {
  buildDeletionEmail,
  buildEnquiryEmail,
} from "../../src/lib/contact-email";

const DETAILS = {
  fullName: "Sara Al Mansoori",
  email: "sara@example.com",
  phone: "55 123 4567",
  e164: "+971551234567",
  whatsapp: true,
  concern: "Partnership or sponsorship",
  message:
    "We would like to talk about sponsoring a race day at Meydan this season.\n\nCould we arrange a call next week?",
};
const OPTIONS = {
  siteUrl: "https://al-leithracing.com",
  sentAt: new Date("2026-10-08T09:30:00Z"),
};

test("the enquiry email shows who wrote, about what, their message and how to reply", async ({
  page,
}) => {
  const email = buildEnquiryEmail(DETAILS, OPTIONS);
  expect(email.subject).toBe(
    "Website enquiry: Partnership or sponsorship (Sara Al Mansoori)",
  );
  await page.setContent(email.html);
  await expect(
    page.getByRole("heading", { level: 1, name: "Sara Al Mansoori" }),
  ).toBeVisible();
  await expect(page.getByText("Received Thu, 8 Oct 2026")).toBeVisible();
  await expect(
    page.getByText("Could we arrange a call next week?"),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Reply to Sara" }),
  ).toHaveAttribute("href", /^mailto:sara@example\.com\?subject=/);
  await expect(
    page.getByRole("link", { name: "Open WhatsApp" }),
  ).toHaveAttribute("href", "https://wa.me/971551234567");
  await expect(page.getByRole("link", { name: "Call" })).toHaveAttribute(
    "href",
    "tel:+971551234567",
  );
  await expect(
    page.getByRole("link", { name: "+971 55 123 4567" }),
  ).toBeVisible();
  // The plain-text copy carries the same facts.
  expect(email.text).toContain("Sara Al Mansoori");
  expect(email.text).toContain("Mobile: +971 55 123 4567");
  expect(email.text).toContain("Could we arrange a call next week?");
});

test("without WhatsApp there is no WhatsApp button", async ({ page }) => {
  const email = buildEnquiryEmail({ ...DETAILS, whatsapp: false }, OPTIONS);
  await page.setContent(email.html);
  await expect(page.getByRole("link", { name: "Open WhatsApp" })).toHaveCount(
    0,
  );
  await expect(page.getByText("No", { exact: true })).toBeVisible();
});

test("anything the visitor typed is shown as text, never as HTML", async ({
  page,
}) => {
  const email = buildEnquiryEmail(
    {
      ...DETAILS,
      fullName: 'Eve <img src=x onerror="alert(1)">',
      message:
        '<a href="https://evil.example">click</a><script>alert(1)</script>',
    },
    OPTIONS,
  );
  await page.setContent(email.html);
  await expect(page.locator("script")).toHaveCount(0);
  await expect(page.locator('a[href="https://evil.example"]')).toHaveCount(0);
  await expect(page.locator("img[onerror]")).toHaveCount(0);
  await expect(
    // (The hidden inbox preview line holds the same text, so take the visible one.)
    page.getByText('<a href="https://evil.example">click</a>').last(),
  ).toBeVisible();
});

test("the subject stays on one line whatever is typed", () => {
  const email = buildEnquiryEmail(
    { ...DETAILS, fullName: "Sara\r\nBcc: someone@example.com" },
    OPTIONS,
  );
  expect(email.subject).not.toMatch(/[\r\n]/);
});

test("the email fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.setContent(buildEnquiryEmail(DETAILS, OPTIONS).html);
  const sideways = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(sideways).toBeLessThanOrEqual(0);
});

test("with the logo inside the email it is referenced by cid, not a web address", () => {
  const inside = buildEnquiryEmail(DETAILS, { ...OPTIONS, inlineLogo: true });
  expect(inside.html).toContain('src="cid:alr-logo"');
  expect(inside.html).not.toContain("leith-logo.png");
  const web = buildEnquiryEmail(DETAILS, OPTIONS);
  expect(web.html).toContain('src="https://al-leithracing.com/leith-logo.png"');
});

test.describe("the account deletion request email", () => {
  const REQUEST = {
    fullName: "Sara Al Mansoori",
    email: "sara@example.com",
    message: "I no longer have the phone I used.",
  };

  test("shows who asks, which account, their note, and what to check before deleting", async ({
    page,
  }) => {
    const email = buildDeletionEmail(REQUEST, OPTIONS);
    expect(email.subject).toBe("Account deletion request (Sara Al Mansoori)");
    await page.setContent(email.html);
    await expect(
      page.getByRole("heading", { level: 1, name: "Sara Al Mansoori" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "sara@example.com" }),
    ).toHaveAttribute("href", "mailto:sara@example.com");
    await expect(page.getByText(REQUEST.message)).toBeVisible();
    for (const words of [email.text, await page.locator("body").innerText()]) {
      expect(words).toContain("Delete nothing now.");
      expect(words).toContain("send a code to that email");
      expect(words).toContain("tap Delete account and type your own password");
      expect(words).toContain("“Remove access” is not enough");
    }
  });

  test("leaves the note out when there is none", () => {
    const email = buildDeletionEmail({ ...REQUEST, message: "" }, OPTIONS);
    expect(email.html).not.toContain("Their note");
    expect(email.text).not.toContain("THEIR NOTE");
  });

  test("shows anything typed as text, and keeps the subject on one line", async ({
    page,
  }) => {
    const email = buildDeletionEmail(
      {
        ...REQUEST,
        fullName: 'Eve\r\nBcc: x@example.com <img src=x onerror="alert(1)">',
        message:
          '<a href="https://evil.example">click</a><script>alert(1)</script>',
      },
      OPTIONS,
    );
    expect(email.subject).not.toMatch(/[\r\n]/);
    await page.setContent(email.html);
    await expect(page.locator("script")).toHaveCount(0);
    await expect(page.locator("img[onerror]")).toHaveCount(0);
    await expect(page.locator('a[href="https://evil.example"]')).toHaveCount(0);
  });

  test("fits a phone screen", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.setContent(buildDeletionEmail(REQUEST, OPTIONS).html);
    const sideways = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(sideways).toBeLessThanOrEqual(0);
  });
});
