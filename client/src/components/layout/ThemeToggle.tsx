"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { closeGateThen, GATE_HOLD_MS } from "@/lib/starting-gate";

/**
 * Switches between the light and the dark look. In the header it is an icon
 * button; in the phone menu (`variant="menu"`) it is a full row that says
 * which look it switches to ("Dark mode" / "Light mode").
 */
export function ThemeToggle({
  labels,
  variant = "icon",
}: {
  labels: {
    toggle: string;
    light: string;
    dark: string;
    darkMode?: string;
    lightMode?: string;
  };
  variant?: "icon" | "menu";
}) {
  const { resolvedTheme, setTheme } = useTheme();
  // The gate closes, the theme switches behind it, then the gate opens.
  const toggle = () =>
    closeGateThen(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"), {
      openAfter: GATE_HOLD_MS,
    });

  if (variant === "menu") {
    return (
      <button
        type="button"
        onClick={toggle}
        className="flex min-h-11 w-full cursor-pointer items-center gap-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:text-primary"
      >
        <MoonIcon
          className="size-4.5 shrink-0 dark:hidden"
          aria-hidden="true"
        />
        <SunIcon
          className="hidden size-4.5 shrink-0 dark:block"
          aria-hidden="true"
        />
        <span className="dark:hidden">{labels.darkMode}</span>
        <span className="hidden dark:inline">{labels.lightMode}</span>
      </button>
    );
  }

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
