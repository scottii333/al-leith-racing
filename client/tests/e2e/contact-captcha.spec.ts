import { expect, type Page, test } from "@playwright/test";

// A stand-in for Google's script: it draws a box named "I'm not a robot" that,
// when ticked, hands the form a token. (The real one is Google's to test.)
const FAKE_GOOGLE = `
  window.grecaptcha = {
    render(el, options) {
      el.innerHTML = '<button type="button" role="checkbox" aria-checked="false" aria-label="I\\'m not a robot" style="width:304px;height:78px">box</button>';
      el.firstChild.addEventListener('click', () => options.callback('test-token'));
      window.__recaptchaTheme = options.theme;
      return 0;
    },
    reset() {},
  };
  window.onRecaptchaReady();
`;

const form = (page: Page) =>
  page.getByRole("region", { name: "Send us a message" });

async function openContact(page: Page, path = "/en/contact") {
  await page.route("https://www.google.com/recaptcha/api.js*", (route) =>
    route.fulfill({ contentType: "text/javascript", body: FAKE_GOOGLE }),
  );
  await page.goto(path);
}

async function fillForm(page: Page) {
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
}

test('the Contact form shows an "I\'m not a robot" box', async ({ page }) => {
  await openContact(page);
  await expect(
    form(page).getByRole("checkbox", { name: "I'm not a robot" }),
  ).toBeVisible();
});

test("sending without ticking the box asks for it and sends nothing", async ({
  page,
}) => {
  await openContact(page);
  let posted = false;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/contact")) posted = true;
  });
  await fillForm(page);
  await form(page).getByRole("button", { name: "Send your message" }).click();
  await expect(form(page).getByRole("alert")).toContainText("Please tick");
  expect(posted).toBe(false);
});

test("after ticking the box the message is sent", async ({ page }) => {
  await openContact(page);
  let body: Record<string, unknown> = {};
  page.on("request", (r) => {
    if (r.url().endsWith("/api/contact")) body = r.postDataJSON();
  });
  await fillForm(page);
  await form(page).getByRole("checkbox", { name: "I'm not a robot" }).click();
  await form(page).getByRole("button", { name: "Send your message" }).click();
  await expect(page.getByText("Thank you — message received")).toBeVisible();
  expect(body.captcha).toBe("test-token");
});

test("with the box on, there is no hidden bots-only field to lose a message", async ({
  page,
}) => {
  await openContact(page);
  await expect(page.locator('input[name="alr_hp_field"]')).toHaveCount(0);
});

test("the box also appears on the Arabic page", async ({ page }) => {
  await openContact(page, "/ar/contact");
  await expect(
    page.getByRole("checkbox", { name: "I'm not a robot" }),
  ).toBeVisible();
});

test("Google's script loads only on the Contact page", async ({ page }) => {
  const asked: string[] = [];
  await page.route("https://www.google.com/recaptcha/**", (route) => {
    asked.push(route.request().url());
    return route.fulfill({ contentType: "text/javascript", body: "" });
  });
  await page.goto("/en");
  await page.goto("/en/about");
  await page.waitForLoadState("networkidle");
  expect(asked).toEqual([]);
});

test.describe("on a 320px phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const locale of ["en", "ar"]) {
    test(`the box shrinks to fit and the /${locale} Contact page never scrolls sideways`, async ({
      page,
    }) => {
      await openContact(page, `/${locale}/contact`);
      const box = page.getByRole("checkbox", { name: "I'm not a robot" });
      await expect(box).toBeVisible();
      // The box sits inside the form on both sides.
      const formBox = (await page.locator("main form").boundingBox())!;
      const { left, right } = await box.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right };
      });
      expect(left).toBeGreaterThanOrEqual(formBox.x - 1);
      expect(right).toBeLessThanOrEqual(formBox.x + formBox.width + 1);
      const sideways = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(sideways).toBeLessThanOrEqual(0);
    });
  }
});
