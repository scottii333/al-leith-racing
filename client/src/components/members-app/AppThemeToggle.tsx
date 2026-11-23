"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

/** Switches the app page between light and dark; until pressed, the page follows the device like the app does. */
export function AppThemeToggle({ label }: { label: string }) {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="inline-flex size-11 items-center justify-center rounded-full text-foreground/75 transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground"
    >
      <SunIcon aria-hidden className="hidden size-5 dark:block" />
      <MoonIcon aria-hidden className="block size-5 dark:hidden" />
    </button>
  );
}
