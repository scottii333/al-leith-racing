"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { closeGateThen, GATE_HOLD_MS } from "@/lib/starting-gate";

/** Switches between the light and the dark look (the sun/moon button in the header). */
export function ThemeToggle({
  labels,
}: {
  labels: { toggle: string; light: string; dark: string };
}) {
  const { resolvedTheme, setTheme } = useTheme();
  // The gate closes, the theme switches behind it, then the gate opens.
  const toggle = () =>
    closeGateThen(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"), {
      openAfter: GATE_HOLD_MS,
    });

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={labels.toggle}
      className="inline-flex size-9 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-primary/10 hover:text-primary"
    >
      <SunIcon className="hidden size-4.5 dark:block" aria-hidden="true" />
      <MoonIcon className="block size-4.5 dark:hidden" aria-hidden="true" />
    </button>
  );
}
