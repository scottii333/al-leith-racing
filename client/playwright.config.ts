import { defineConfig, devices } from "@playwright/test";

// The reCAPTCHA check (playwright.captcha.config.ts) runs its own build on another port.
const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3100);

export default defineConfig({
  testDir: "./tests/e2e",
  testIgnore: /contact-captcha\.spec\.ts$/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Every test starts as a returning visitor who has already answered the
    // cookie banner, so it never covers anything; cookie-banner.spec.ts starts fresh.
    storageState: {
      cookies: [],
      origins: [
        {
          origin: `http://localhost:${PORT}`,
          localStorage: [
            {
              name: "alr-cookie-consent",
              value: JSON.stringify({ analytics: false, version: 1 }),
            },
          ],
        },
      ],
    },
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
      testIgnore: [/\.mobile\.spec\.ts$/, /contact-captcha\.spec\.ts$/],
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      testMatch: /\.mobile\.spec\.ts$/,
    },
    {
      name: "desktop-safari",
      use: {
        ...devices["Desktop Safari"],
        viewport: { width: 1440, height: 900 },
      },
      testMatch: /\.cross\.spec\.ts$/,
    },
    {
      name: "desktop-firefox",
      use: {
        ...devices["Desktop Firefox"],
        viewport: { width: 1440, height: 900 },
      },
      testMatch: /\.cross\.spec\.ts$/,
    },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    // The contact form is accepted but not emailed during tests.
    env: {
      CONTACT_DRY_RUN: "1",
      // Never pick the reCAPTCHA secret up from .env.local while testing.
      RECAPTCHA_SECRET_KEY: "",
      NEXT_PUBLIC_RECAPTCHA_SITE_KEY:
        process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? "",
    },
    url: `http://localhost:${PORT}/en`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
