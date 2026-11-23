"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { closeGateThen, GATE_HOLD_MS } from "@/lib/starting-gate";

/** Switches the app page between light and dark; the page opens light until it is pressed. */
export function AppThemeToggle({ label }: { label: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  // Like the website: the gate closes, the theme switches behind it, then the gate opens.
  const toggle = () =>
    closeGateThen(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"), {
      openAfter: GATE_HOLD_MS,
    });

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={toggle}
      className="inline-flex size-11 items-center justify-center rounded-full text-foreground/75 transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground"
    >
      <SunIcon aria-hidden className="hidden size-5 dark:block" />
      <MoonIcon aria-hidden className="block size-5 dark:hidden" />
    </button>
  );
}
