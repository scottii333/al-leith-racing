import { expect, test } from "@playwright/test";

test("the bare address moves permanently to the English homepage", async ({
  request,
}) => {
  const response = await request.get("/", { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  expect(
    new URL(response.headers()["location"], "http://localhost").pathname,
  ).toBe("/en");
});

test("an Arabic browser is still sent to the Arabic homepage", async ({
  request,
}) => {
  const response = await request.get("/", {
    maxRedirects: 0,
    headers: { "Accept-Language": "ar" },
  });
  expect(response.status()).toBe(307);
  expect(
    new URL(response.headers()["location"], "http://localhost").pathname,
  ).toBe("/ar");
});
