import "./playwright.captcha.env";

import { defineConfig, devices } from "@playwright/test";

import base from "./playwright.config";

/**
 * Checks the Contact form's "I'm not a robot" box. The box only exists when
 * the site is built with a reCAPTCHA site key, which would make every other
 * contact test fail, so it has its own build on its own port.
 * Run with `npm run test:e2e:captcha`.
 */
export default defineConfig({
  ...base,
  testIgnore: undefined,
  testMatch: /contact-captcha\.spec\.ts$/,
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
});
