import { expect, type Page, test } from "@playwright/test";

const form = (page: Page) =>
  page.getByRole("region", { name: "Send us a message" });

test.beforeEach(async ({ page }) => {
  await page.goto("/en/contact");
});

test("the Contact Us menu link opens the page with one heading and every field", async ({
  page,
}) => {
  await page.goto("/en");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Contact Us" })
    .click();
  await expect(page).toHaveURL(/\/en\/contact$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const f = form(page);
  await expect(f.getByLabel("Full name")).toBeVisible();
  await expect(f.getByLabel("Email address")).toBeVisible();
  await expect(f.getByLabel("Mobile number")).toBeVisible();
  await expect(
    f.getByRole("switch", { name: "WhatsApp connected?" }),
  ).toBeChecked();
  await expect(f.getByRole("combobox", { name: /Concern/ })).toBeVisible();
  await expect(f.getByLabel("Message")).toBeVisible();
  await expect(
    f.getByRole("button", { name: "Send your message" }),
  ).toBeVisible();
});

test("sending an empty form shows a message under each field and focuses the first", async ({
  page,
}) => {
  const f = form(page);
  await f.getByRole("button", { name: "Send your message" }).click();
  await expect(f.getByText("This field is required.")).toHaveCount(5);
  await expect(f.getByLabel("Full name")).toBeFocused();
  await expect(f.getByLabel("Full name")).toHaveAttribute(
    "aria-invalid",
    "true",
  );

  await f.getByLabel("Full name").fill("Sara Al Mansoori");
  await expect(f.getByLabel("Full name")).not.toHaveAttribute(
    "aria-invalid",
    "true",
  );
});

test("checks the email and number formats", async ({ page }) => {
  const f = form(page);
  await f.getByLabel("Full name").fill("Sara Al Mansoori");
  await f.getByLabel("Email address").fill("not-an-email");
  await f.getByLabel("Mobile number").fill("12");
  await f.getByLabel("Message").fill("Hello there, I'd love to visit.");
  await f.getByRole("button", { name: "Send your message" }).click();
  await expect(f.getByText("Please check this and try again.")).toHaveCount(2);
});

test("the number is checked for the chosen country and formatted as you type", async ({
  page,
}) => {
  const f = form(page);
  const phone = f.getByLabel("Mobile number");
  await f.getByRole("combobox", { name: /Country code/ }).click();
  await page.getByPlaceholder("Search country or code").fill("united states");
  await page
    .getByRole("option", { name: /United States/ })
    .first()
    .click();
  await phone.pressSequentially("2025550123");
  await expect(phone).toHaveValue("(202) 555-0123");

  await phone.fill("1234567");
  await f.getByLabel("Full name").fill("Sara Al Mansoori");
  await f.getByLabel("Email address").fill("sara@example.com");
  await f.getByLabel("Message").fill("Hello there, I'd love to visit.");
  await f.getByRole("button", { name: "Send your message" }).click();
  await expect(f.getByText("Please check this and try again.")).toBeVisible();
});

test("the message box counts characters up to 1000", async ({ page }) => {
  const f = form(page);
  await expect(f.getByText("0 / 1000")).toBeVisible();
  await f.getByLabel("Message").fill("Hello stable");
  await expect(f.getByText("12 / 1000")).toBeVisible();
  await expect(f.getByLabel("Message")).toHaveAttribute("maxlength", "1000");
});

test("the WhatsApp switch toggles between Yes and No", async ({ page }) => {
  const f = form(page);
  const toggle = f.getByRole("switch", { name: "WhatsApp connected?" });
  await expect(f.getByText("Yes", { exact: true })).toBeVisible();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(f.getByText("No", { exact: true })).toBeVisible();
});

test("the concern list offers horse-related topics", async ({ page }) => {
  const f = form(page);
  await f.getByRole("combobox", { name: /Concern/ }).click();
  const options = page.getByRole("option");
  await expect(options).toHaveCount(6);
  await expect(options.first()).toHaveText("Buying or investing in a horse");
  await page.getByRole("option", { name: "Visiting the stables" }).click();
  await expect(f.getByRole("combobox", { name: /Concern/ })).toContainText(
    "Visiting the stables",
  );
});

test("the country code picker is searchable, square-cornered, and lists every country", async ({
  page,
}) => {
  const f = form(page);
  const trigger = f.getByRole("combobox", { name: /Country code/ });
  await expect(trigger).toContainText("+971");
  await expect(trigger).toHaveCSS("border-radius", "0px");
  await trigger.click();

  const search = page.getByPlaceholder("Search country or code");
  await expect(search).toBeFocused();
  await expect(search.locator("..")).toHaveCSS("border-radius", "0px");
  expect(await page.getByRole("option").count()).toBeGreaterThan(100);
  await expect(page.getByRole("option").first()).toContainText(
    "United Arab Emirates",
  );

  await search.fill("phil");
  await expect(page.getByRole("option")).toHaveCount(1);
  await expect(page.getByRole("option")).toContainText("Philippines");
  await expect(page.getByRole("option")).toContainText("+63");
  await page.getByRole("option").click();
  await expect(trigger).toContainText("+63");

  await trigger.click();
  await page.getByPlaceholder("Search country or code").fill("44");
  await expect(
    page.getByRole("option", { name: /United Kingdom/ }),
  ).toBeVisible();
  await page.getByPlaceholder("Search country or code").fill("zzzz");
  await expect(page.getByText("No country found.")).toBeVisible();
});

test("a valid message is accepted and a thank-you replaces the form", async ({
  page,
}) => {
  const f = form(page);
  await f.getByLabel("Full name").fill("Sara Al Mansoori");
  await f.getByLabel("Email address").fill("sara@example.com");
  await f.getByLabel("Mobile number").fill("55 123 4567");
  await f.getByRole("combobox", { name: /Concern/ }).click();
  await page
    .getByRole("option", { name: "Partnership or sponsorship" })
    .click();
  await f
    .getByLabel("Message")
    .fill("We would like to talk about sponsoring a race day.");
  await f.getByRole("button", { name: "Send your message" }).click();
  await expect(f.getByText("Thank you — message received")).toBeVisible();
  await expect(page.locator("body > canvas")).toHaveCount(1); // confetti

  await f.getByRole("button", { name: "Send another message" }).click();
  await expect(f.getByLabel("Full name")).toHaveValue("");
});

test("works in Arabic with translated labels, countries, and a mirrored layout", async ({
  page,
}) => {
  await page.goto("/ar/contact");
  await expect(
    page.getByRole("heading", { level: 1, name: "اتصل بنا" }),
  ).toBeVisible();
  const f = page.getByRole("region", { name: "أرسل لنا رسالة" });
  await expect(f.getByLabel("الاسم الكامل")).toBeVisible();
  await f.getByRole("button", { name: "أرسل رسالتك" }).click();
  await expect(f.getByText("هذا الحقل مطلوب.").first()).toBeVisible();
  await f.getByRole("combobox", { name: /رمز الدولة/ }).click();
  await expect(page.getByRole("option").first()).toContainText("الإمارات");
});

test("has page metadata and structured data for search engines", async ({
  page,
}) => {
  await expect(page).toHaveTitle(/Contact Us/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /Al Leith Racing/,
  );
  const ld = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  const graph = JSON.parse(ld!)["@graph"] as {
    "@type": string;
    telephone?: string;
  }[];
  expect(graph.map((node) => node["@type"])).toEqual([
    "ContactPage",
    "SportsOrganization",
    "BreadcrumbList",
  ]);
  expect(graph[1].telephone).toBeTruthy();
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the page is shown right away", async ({ page }) => {
    await page.goto("/en/contact");
    await expect(page.locator("[data-reveal]")).toHaveCount(0);
  });

  test("a successful send shows the thank-you without confetti", async ({
    page,
  }) => {
    await page.goto("/en/contact");
    const f = form(page);
    await f.getByLabel("Full name").fill("Sara Al Mansoori");
    await f.getByLabel("Email address").fill("sara@example.com");
    await f.getByLabel("Mobile number").fill("55 123 4567");
    await f.getByRole("combobox", { name: /Concern/ }).click();
    await page.getByRole("option", { name: "Visiting the stables" }).click();
    await f.getByLabel("Message").fill("We would like to visit the stables.");
    await f.getByRole("button", { name: "Send your message" }).click();
    await expect(f.getByText("Thank you — message received")).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page.locator("body > canvas")).toHaveCount(0);
  });
});

test("mistakes are shown in plain bright red while the field borders stay navy blue", async ({
  page,
}) => {
  const f = form(page);
  await f.getByRole("button", { name: "Send your message" }).click();
  const message = f.getByText("This field is required.").first();
  await expect(message).toHaveCSS("color", "rgb(220, 38, 38)");
  const border = await f
    .getByLabel("Full name")
    .evaluate((el) => getComputedStyle(el).borderTopColor);
  const [r, , b] = border.match(/\d+/g)!.map(Number);
  expect(b).toBeGreaterThan(r); // blue, not red
});

test("a valid number shows the formatted number so people can double-check it", async ({
  page,
}) => {
  const f = form(page);
  await f.getByLabel("Mobile number").fill("58 865 9313");
  await expect(f.getByText("Check if the number is correct:")).toBeVisible();
  await expect(f.getByText("+971 58 865 9313")).toBeVisible();
  await f.getByLabel("Mobile number").fill("58 86");
  await expect(
    f.getByText("doesn't look like a valid United Arab Emirates number"),
  ).toBeVisible();
});

test("the side column explains what happens next and shows the stables picture", async ({
  page,
}) => {
  const side = page.getByRole("complementary");
  await expect(
    side.getByRole("heading", { name: "What happens next" }),
  ).toBeVisible();
  await expect(
    side.getByRole("listitem").filter({ hasText: "We reply within a day" }),
  ).toBeVisible();
  await expect(
    side.getByRole("img", { name: /Two jockeys racing neck and neck/ }),
  ).toBeVisible();
});

test("the Visit the stables picture is the owner's own photo", async ({
  page,
}) => {
  const photo = page.getByRole("img", {
    name: /Two jockeys racing neck and neck/,
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain("dirt-track-close-finish");
  await page.goto("/en");
  const home = page.getByRole("img", {
    name: /Two jockeys racing neck and neck/,
  });
  await expect(home).toBeAttached();
  expect(await home.getAttribute("src")).toContain("dirt-track-close-finish");
});

test("the side column also shows Instagram, TikTok and Facebook", async ({
  page,
}) => {
  const side = page.getByRole("complementary");
  for (const [name, href] of [
    ["Instagram", "https://www.instagram.com/alleithracing/"],
    ["TikTok", "https://www.tiktok.com/@.al.laith.stables"],
    ["Facebook", "https://www.facebook.com/profile.php?id=61575973918382"],
  ]) {
    await expect(
      side.getByRole("link", { name: new RegExp(name) }),
    ).toHaveAttribute("href", href);
  }
});

test("an address with a topic opens the form with that topic chosen", async ({
  page,
}) => {
  await page.goto("/en/contact?topic=media");
  await expect(
    form(page).getByRole("combobox", { name: /Concern/ }),
  ).toContainText("Media and press");
  // An unknown topic is ignored.
  await page.goto("/en/contact?topic=unknown");
  await expect(
    form(page).getByRole("combobox", { name: /Concern/ }),
  ).not.toContainText("Media and press");
});
