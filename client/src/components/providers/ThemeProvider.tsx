"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

// next-themes renders an inline <script> to set the theme class before
// hydration (avoids a flash of the wrong theme). React 19 added a dev-only
// warning for script tags rendered inside components; the script still runs
// correctly via the server-rendered HTML, so this is a known false positive
// (see https://github.com/pacocoursey/next-themes/issues/387). Filtering
// only this exact message, dev-only — every other console.error still shows.
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    if (
      typeof args[0] === "string" &&
      args[0].includes("Encountered a script tag")
    ) {
      return;
    }
    originalError.apply(console, args);
  };
}

export function ThemeProvider(
  props: ComponentProps<typeof NextThemesProvider>,
) {
  return <NextThemesProvider {...props} />;
}
