import { expect, type Page, test } from "@playwright/test";

const APP = `http://app.localhost:${process.env.PLAYWRIGHT_PORT ?? 3100}`;

const PAGES = [
  {
    path: "terms",
    title: "Terms & Conditions",
    sections: 15,
    updated: "26 December 2026",
    modified: "2026-12-26",
  },
  {
    path: "privacy",
    title: "Privacy Policy",
    sections: 20,
    updated: "26 December 2026",
    modified: "2026-12-26",
  },
  {
    path: "cookies",
    title: "Cookies Policy",
    sections: 7,
    updated: "26 December 2026",
    modified: "2026-12-26",
  },
] as const;

const body = (page: Page) => page.locator("main").innerText();

for (const { path, title, sections, updated, modified } of PAGES) {
  test.describe(`/en/${path}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/en/${path}`);
    });

    test("is a complete page: one heading, the date, an introduction and every section", async ({
      page,
    }) => {
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(
        page.getByRole("heading", { level: 1, name: title }),
      ).toBeVisible();
      await expect(page.getByText(`Last updated ${updated}`)).toBeVisible();
      const main = page.locator("main");
      await expect(main.locator("section[id]")).toHaveCount(sections);
      // Every section has a heading and real text under it.
      const sectionTexts = await main
        .locator("section[id]")
        .evaluateAll((els) =>
          els.map((el) => ({
            hasHeading: Boolean(el.querySelector("h2")),
            words: (el.textContent ?? "").split(/\s+/).length,
          })),
        );
      for (const entry of sectionTexts) {
        expect(entry.hasHeading).toBe(true);
        expect(entry.words).toBeGreaterThan(8);
      }
    });

    test("has no placeholder text and names the real contact address", async ({
      page,
    }) => {
      const text = await body(page);
      expect(text).not.toMatch(
        /lorem|ipsum|TODO|TBD|\[insert|placeholder|coming soon/i,
      );
      expect(text).not.toMatch(/\[[^\]]*\]/);
      expect(text).toContain("info@al-leithracing.com");
    });

    test("lists its sections, and each link jumps to its section", async ({
      page,
    }) => {
      const links = page
        .getByRole("navigation", { name: "On this page" })
        .getByRole("link");
      await expect(links).toHaveCount(sections);
      await links.nth(sections - 1).click();
      await expect(page).toHaveURL(new RegExp(`#.+$`));
      const id = new URL(page.url()).hash.slice(1);
      await expect(page.locator(`#${id}`)).toBeInViewport();
    });

    test("is opened by its footer link, and ends with the contact block", async ({
      page,
    }) => {
      await page.goto("/en");
      await page
        .getByRole("contentinfo")
        .getByRole("navigation", { name: "Legal" })
        .getByRole("link", { name: title })
        .click();
      await expect(page).toHaveURL(new RegExp(`/en/${path}$`));
      await expect(
        page.getByRole("heading", { level: 2, name: "Talk to the stable" }),
      ).toBeAttached();
    });

    test("describes itself to search engines", async ({ page }) => {
      await expect(page).toHaveTitle(new RegExp(title));
      const graph = JSON.parse(
        (await page
          .locator('script[type="application/ld+json"]')
          .first()
          .textContent())!,
      )["@graph"] as { "@type": string; dateModified?: string }[];
      expect(graph.map((node) => node["@type"])).toEqual([
        "WebPage",
        "SportsOrganization",
        "BreadcrumbList",
      ]);
      expect(graph[0].dateModified).toBe(modified);
    });
  });
}

test("the Privacy Policy says what this site really does", async ({ page }) => {
  await page.goto("/en/privacy");
  const text = await body(page);
  // What the contact form collects.
  for (const word of [
    "full name",
    "email address",
    "mobile number",
    "WhatsApp",
    "message",
  ]) {
    expect(text).toContain(word);
  }
  // Who handles it, and that nothing is sold or tracked.
  expect(text).toContain("Resend");
  expect(text).toContain("We do not sell your personal information");
  expect(text).toContain(
    "We do not use analytics or advertising trackers on this site at present",
  );
  // The usual rights, and how to use them.
  for (const right of ["a copy", "correct", "delete", "object", "complain"]) {
    expect(text).toContain(right);
  }
});

test("the Privacy Policy names who receives what from the app, in both languages", async ({
  page,
}) => {
  await page.goto("/en/privacy");
  await expect(page.locator("#who")).toContainText("MIDLINE INVESTMENT L.L.C");
  await expect(page.locator("#sharing")).toContainText(
    "our server sends it the new or changed English words",
  );
  await expect(page.locator("#app-keeping")).toContainText("Stockholm, Sweden");
  // Apple asks the policy to confirm this about every company that receives app data (guideline 5.1.1(i)).
  await expect(page.locator("#sharing")).toContainText(
    "We use only companies that give it the same or equal protection",
  );
  await page.goto("/ar/privacy");
  await expect(page.locator("#who")).toContainText("MIDLINE INVESTMENT L.L.C");
  await expect(page.locator("#sharing")).toContainText("OpenAI");
  await expect(page.locator("#sharing")).toContainText("أو حماية مساوية لها");
  await expect(page.locator("#app-keeping")).toContainText("ستوكهولم");
});

test("the Privacy Policy promises the deletion the nightly clean-up does", async ({
  page,
}) => {
  await page.goto("/en/privacy");
  const keeping = page.locator("#app-keeping");
  await expect(keeping).toContainText(
    "gone from our storage within 30 days after they are removed or replaced",
  );
  await expect(keeping).toContainText("deleted 90 days after it was made");
  await expect(keeping).toContainText(
    "when the phone has not sent it to us for 90 days",
  );
  await expect(page.locator("#app-visitors")).toContainText(
    "when the phone has not sent it to us for 90 days",
  );
  await expect(page.locator("#app-delete")).toContainText(
    "are deleted automatically, within 30 days",
  );
  await expect(keeping).toContainText(
    "we keep every photo and video its trainer sent for updates",
  );
  await expect(keeping).toContainText(
    "Database backups: no longer than 14 days",
  );
  expect(await body(page)).not.toContain("not yet deleted automatically");
});

test("the Privacy Policy says Expo gets no speed figures or other crash reports", async ({
  page,
}) => {
  await page.goto("/en/privacy");
  const phone = page.locator("#app-phone");
  await expect(phone).toContainText(
    "When the app opens, it asks Expo, the service that delivers our app updates",
  );
  await expect(phone).toContainText(
    "Expo gets no speed figures, screen names or other crash reports from the app",
  );
  expect(await body(page)).not.toMatch(/crash and speed/i);
  await page.goto("/ar/privacy");
  await expect(page.locator("#app-phone")).toContainText(
    "ولا تتلقى Expo من التطبيق أرقام سرعة",
  );
});

test("the Cookies Policy offers nothing to accept, in both languages", async ({
  page,
}) => {
  await page.goto("/en/cookies");
  await expect(page.locator("#choices")).toContainText(
    "there is nothing to accept or refuse",
  );
  expect(await body(page)).not.toMatch(/accept all|essential only|customise/i);
  await page.goto("/ar/cookies");
  await expect(page.locator("#choices")).toContainText(
    "فلا يوجد ما تقبله أو ترفضه",
  );
  expect(await body(page)).not.toContain("قبول الكل");
});

test("the Privacy Policy covers the account deletion form and links to it", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/privacy");
  const text = await body(page);
  expect(text).toContain(
    "If you use the account deletion form, we receive your full name, the email address of the account and your note",
  );
  expect(text).toContain("We keep an enquiry or a deletion request");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Ask for your account to be deleted" })
    .click();
  await expect(page).toHaveURL(/\/en\/delete-account$/);
});

test("the Cookies Policy table matches what the site really stores", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/cookies");
  const rows = page.getByRole("table").getByRole("row");
  // Header row plus five items.
  await expect(rows).toHaveCount(6);
  const listed = await page
    .getByRole("table")
    .getByRole("rowheader")
    .allInnerTexts();
  expect(listed).toEqual([
    "NEXT_LOCALE",
    "theme",
    "alr-app-theme",
    "alr-cookie-consent",
    "alr-gate-shown",
  ]);

  // Switching language (the browser prefers English) saves the language cookie.
  await page.goto("/ar");
  expect((await context.cookies()).map((cookie) => cookie.name)).toEqual([
    "NEXT_LOCALE",
  ]);

  // Switching the theme saves the theme; together with the cookie answer and
  // the opening animation, that is everything the site keeps.
  await page.goto("/en");
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  expect((await context.cookies()).map((cookie) => cookie.name)).toEqual([
    "NEXT_LOCALE",
  ]);
  const stored = await page.evaluate(() => ({
    local: Object.keys(localStorage).sort(),
    session: Object.keys(sessionStorage).sort(),
  }));
  expect(stored.local).toEqual(["alr-cookie-consent", "theme"]);
  expect(stored.session).toEqual(["alr-gate-shown"]);
});

// The Cookies Policy must not promise that the whole site opens in a saved language.
test("a saved language moves short addresses but not the home address", async ({
  request,
}) => {
  const headers = { Cookie: "NEXT_LOCALE=ar" };
  const home = await request.get("/", { headers, maxRedirects: 0 });
  expect(await home.text()).toContain('lang="en"');
  const short = await request.get("/contact", { headers, maxRedirects: 0 });
  expect(
    new URL(short.headers()["location"], "http://localhost").pathname,
  ).toBe("/ar/contact");
});

test("the app's introduction page saves only what the Cookies Policy says", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${APP}/`);
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("link", { name: "العربية" }).click();
  await expect(page).toHaveURL(`${APP}/ar`);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(() => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
    })),
  ).toEqual({ local: ["alr-app-theme"], session: ["alr-gate-shown"] });
});

test("the Cookies Policy points to Cookie notice, which shows the notice again", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/cookies");
  await expect(page.getByText(/Cookie notice/).first()).toBeVisible();
  await page
    .getByRole("contentinfo")
    .getByRole("button", { name: "Cookie notice" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Cookies and your privacy" }),
  ).toBeVisible();
});

test("the cookie notice's Cookie policy link opens the policy", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  await page
    .getByRole("contentinfo")
    .getByRole("button", { name: "Cookie notice" })
    .click();
  await page
    .getByRole("dialog", { name: "Cookies and your privacy" })
    .getByRole("link", { name: "Cookie policy" })
    .click();
  await expect(page).toHaveURL(/\/en\/cookies$/);
});

for (const { path, heading, table, updated } of [
  {
    path: "terms",
    heading: "الشروط والأحكام",
    table: false,
    updated: "26 ديسمبر 2026",
  },
  {
    path: "privacy",
    heading: "سياسة الخصوصية",
    table: false,
    updated: "26 ديسمبر 2026",
  },
  {
    path: "cookies",
    heading: "سياسة ملفات تعريف الارتباط",
    table: true,
    updated: "26 ديسمبر 2026",
  },
]) {
  test(`/ar/${path} works in Arabic, right to left`, async ({ page }) => {
    await page.goto(`/ar/${path}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    await expect(page.getByText(`آخر تحديث: ${updated}`)).toBeVisible();
    expect(await body(page)).toContain("info@al-leithracing.com");
    if (table) {
      await expect(page.getByRole("table").getByRole("row")).toHaveCount(6);
    }
  });
}

test.describe("the contents list follows the reader", () => {
  const contents = (page: Page) =>
    page.getByRole("navigation", { name: "On this page" });
  const goTo = (page: Page, id: string) =>
    page.evaluate((target) => {
      document
        .getElementById(target)!
        .scrollIntoView({ block: "start", behavior: "instant" });
    }, id);

  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  test("highlights the section being read, as you scroll down and back up", async ({
    page,
  }) => {
    await page.goto("/en/privacy");
    const current = contents(page).locator('a[aria-current="location"]');
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText(/Who is responsible/);

    await goTo(page, "sharing");
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText(/Who we share it with/);

    await goTo(page, "rights");
    await expect(current).toHaveText(/Your rights/);

    await goTo(page, "collect");
    await expect(current).toHaveText(/What we collect/);
  });

  test("the last section is highlighted at the very end of the page", async ({
    page,
  }) => {
    await page.goto("/en/cookies");
    await page.evaluate(() =>
      window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
    );
    await expect(
      contents(page).locator('a[aria-current="location"]'),
    ).toHaveText(/Contact/);
  });

  test("clicking an entry highlights it at once and takes you there", async ({
    page,
  }) => {
    await page.goto("/en/terms");
    await contents(page)
      .getByRole("link", { name: /Our responsibility/ })
      .click();
    await expect(page).toHaveURL(/#liability$/);
    await expect(
      contents(page).locator('a[aria-current="location"]'),
    ).toHaveText(/Our responsibility/);
  });

  test("on the light page the highlight is old-money red: red text on a soft red background", async ({
    page,
  }) => {
    await page.goto("/en/privacy");
    await goTo(page, "sharing");
    const current = contents(page).locator('a[aria-current="location"]');
    const label = contents(page).getByText("On this page");
    // Same red as the page's other red text.
    const red = await label.evaluate((el) => getComputedStyle(el).color);
    await expect(current).toHaveCSS("color", red);
    await expect(current).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(current).toHaveCSS("border-inline-start-color", red);
    // The other entries are plain.
    const other = contents(page).getByRole("link", {
      name: /Who is responsible/,
    });
    await expect(other).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });

  test("on the dark page the highlight is old-money white: the same colour for text and a soft background", async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await page.goto("/en/privacy");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await goTo(page, "sharing");
    const current = contents(page).locator('a[aria-current="location"]');
    await expect(current).toHaveCSS("color", "rgb(253, 251, 246)");
    await expect(current).toHaveCSS(
      "border-inline-start-color",
      "rgb(253, 251, 246)",
    );
    await expect(current).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });

  test("works in Arabic too", async ({ page }) => {
    await page.goto("/ar/privacy");
    await goTo(page, "rights");
    await expect(
      page
        .getByRole("navigation", { name: "في هذه الصفحة" })
        .locator('a[aria-current="location"]'),
    ).toHaveText(/حقوقك/);
  });
});

test.describe("/en/privacy covers the app", () => {
  test("says what the app keeps, uses, how long, and how to delete an account", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en/privacy");
    const main = page.locator("main");
    for (const id of [
      "app-visitors",
      "app",
      "app-who-sees",
      "people",
      "app-phone",
      "app-keeping",
      "app-delete",
    ]) {
      await expect(main.locator(`section#${id}`)).toHaveCount(1);
    }
    const text = await body(page);
    expect(text).toContain("Delete account");
    expect(text).toContain("14 days");
    expect(text).toContain("Amazon Cognito");
    expect(text).not.toMatch(/seen by/i);
  });

  test("the Arabic page has the same sections", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/ar/privacy");
    await expect(page.locator("main section[id]")).toHaveCount(20);
  });
});

test.describe("/en/terms covers the app", () => {
  test("has the members' area, the community rules, what you post, removal and notifications", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en/terms");
    for (const id of [
      "app",
      "app-rules",
      "app-content",
      "app-removal",
      "app-notices",
    ]) {
      await expect(page.locator(`main section#${id}`)).toHaveCount(1);
    }
    const text = await body(page);
    expect(text).toContain("there is no sign-up");
    expect(text).toContain("Report anything that breaks the rules");
    // In the app the admin removes someone else's update only from a report.
    expect(text).toContain("remove a reported update, or a comment");
  });

  test("the Arabic page has the same sections", async ({ page }) => {
    await page.goto("/ar/terms");
    await expect(page.locator("main section[id]")).toHaveCount(15);
  });
});
