import { expect, test } from "@playwright/test";

test("the bare address is the English homepage itself, not a redirect", async ({
  request,
}) => {
  const response = await request.get("/", { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain('lang="en"');
});

test("an Arabic browser also gets the English homepage at the bare address", async ({
  request,
}) => {
  const response = await request.get("/", {
    maxRedirects: 0,
    headers: { "Accept-Language": "ar" },
  });
  expect(response.status()).toBe(200);
});

test("/en moves permanently to the bare address, keeping what follows it", async ({
  request,
}) => {
  const response = await request.get("/en?ref=card", { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  const location = new URL(response.headers()["location"], "http://localhost");
  expect(location.pathname + location.search).toBe("/?ref=card");
});

const SHORT_ADDRESSES = [
  "/about",
  "/team",
  "/leith-jumping",
  "/achievements",
  "/calendar",
  "/news",
  "/contact",
  "/terms",
  "/privacy",
  "/cookies",
  "/delete-account",
];

for (const path of SHORT_ADDRESSES) {
  test(`${path} (no language) moves permanently to the English page`, async ({
    request,
  }) => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(
      new URL(response.headers()["location"], "http://localhost").pathname,
    ).toBe(`/en${path}`);
  });
}

test("a short address keeps what follows it (?topic=…) when it moves", async ({
  request,
}) => {
  const response = await request.get("/contact?topic=media", {
    maxRedirects: 0,
  });
  expect(response.status()).toBe(308);
  expect(response.headers()["location"]).toContain("/en/contact?topic=media");
});

test("an Arabic browser is still sent to the Arabic page for a short address, temporarily", async ({
  request,
}) => {
  const response = await request.get("/contact", {
    maxRedirects: 0,
    headers: { "Accept-Language": "ar" },
  });
  expect(response.status()).toBe(307);
  expect(
    new URL(response.headers()["location"], "http://localhost").pathname,
  ).toBe("/ar/contact");
});

test("a made-up address is never moved permanently", async ({ request }) => {
  const response = await request.get("/not-a-page", { maxRedirects: 0 });
  expect(response.status()).not.toBe(308);
});
