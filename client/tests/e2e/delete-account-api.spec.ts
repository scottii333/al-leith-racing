import { expect, test } from "@playwright/test";

import { POST } from "../../src/app/api/contact/route";

const REQUEST = {
  kind: "account-deletion",
  fullName: "Sara Al Mansoori",
  email: "sara@example.com",
  message: "",
};

test.describe("the account deletion request on the test server (it never emails anyone)", () => {
  test("accepts a request, with or without a note, and never says whether the account exists", async ({
    request,
  }) => {
    const answers = [];
    for (const data of [
      REQUEST,
      { ...REQUEST, email: "nobody@example.com", message: "My old phone." },
      { kind: REQUEST.kind, fullName: "Sara", email: REQUEST.email },
    ]) {
      const response = await request.post("/api/contact", { data });
      expect(response.headers()["cache-control"]).toContain("no-store");
      answers.push([response.status(), await response.json()]);
    }
    expect(answers).toEqual([
      [200, { ok: true }],
      [200, { ok: true }],
      [200, { ok: true }],
    ]);
  });

  test("refuses a wrong request and says which fields are wrong", async ({
    request,
  }) => {
    const response = await request.post("/api/contact", {
      data: {
        ...REQUEST,
        fullName: " ",
        email: "a@example.com\r\nBcc: b@example.com",
        message: "x".repeat(1001),
      },
    });
    expect(response.status()).toBe(400);
    expect((await response.json()).fields).toEqual({
      fullName: "required",
      email: "invalid",
      message: "tooLong",
    });
  });

  test("refuses a request with the hidden box filled in, and says so", async ({
    request,
  }) => {
    const response = await request.post("/api/contact", {
      data: { ...REQUEST, website: "https://spam.example" },
    });
    expect(response.status()).toBe(400);
    expect((await response.json()).ok).toBe(false);
  });

  test("a message without the deletion mark is still checked as a Contact message", async ({
    request,
  }) => {
    const response = await request.post("/api/contact", {
      data: { ...REQUEST, kind: undefined },
    });
    expect(response.status()).toBe(400);
    const { fields } = await response.json();
    expect(Object.keys(fields)).toEqual(
      expect.arrayContaining(["phone", "concern", "message"]),
    );
  });
});

// The test server skips the flood limit and the robot check, so here the same
// code runs with a pretend Resend and Google: nothing leaves this computer.
test.describe("the guards of the live site", () => {
  const realFetch = globalThis.fetch;
  const realEnv = { ...process.env };
  let emails: Record<string, string>[] = [];
  let robotCheck: { asked: number; passes: boolean };

  test.beforeEach(() => {
    emails = [];
    robotCheck = { asked: 0, passes: true };
    process.env.RESEND_API_KEY = "test-key";
    delete process.env.CONTACT_DRY_RUN;
    delete process.env.RECAPTCHA_SECRET_KEY;
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      if (url === "https://api.resend.com/emails") {
        emails.push(JSON.parse(String(init?.body)));
        return Response.json({ id: "test" });
      }
      if (url.startsWith("https://www.google.com/recaptcha/")) {
        robotCheck.asked += 1;
        return Response.json({ success: robotCheck.passes });
      }
      return new Response("", { status: 404 });
    };
  });

  test.afterEach(() => {
    globalThis.fetch = realFetch;
    process.env = { ...realEnv };
  });

  const post = (visitor: string, extra: Record<string, unknown> = {}) =>
    POST(
      new Request("https://al-leithracing.com/api/contact", {
        method: "POST",
        headers: { "x-forwarded-for": visitor },
        body: JSON.stringify({ ...REQUEST, ...extra }),
      }),
    );

  test("one request is one email to the stable, which can answer the address typed", async () => {
    expect((await post("192.0.2.1")).status).toBe(200);
    expect(emails).toHaveLength(1);
    expect(emails[0]).toMatchObject({
      to: ["info@al-leithracing.com"],
      reply_to: "sara@example.com",
      subject: "Account deletion request (Sara Al Mansoori)",
    });
  });

  test("the sixth request in ten minutes from one visitor is refused", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i += 1) {
      statuses.push((await post("192.0.2.2")).status);
    }
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    expect(emails).toHaveLength(5);
  });

  test("with the robot check on, nothing is sent without a ticked box that Google accepts", async () => {
    process.env.RECAPTCHA_SECRET_KEY = "test-secret";
    expect((await post("192.0.2.3")).status).toBe(400);
    expect(robotCheck.asked).toBe(0);

    robotCheck.passes = false;
    const refused = await post("192.0.2.3", { captcha: "tick" });
    expect(refused.status).toBe(400);
    expect(await refused.json()).toEqual({ ok: false, error: "captcha" });
    expect(emails).toHaveLength(0);

    robotCheck.passes = true;
    expect((await post("192.0.2.3", { captcha: "tick" })).status).toBe(200);
    expect(emails).toHaveLength(1);
  });
});
