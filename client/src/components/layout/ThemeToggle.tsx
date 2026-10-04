"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeToggle({
  labels,
}: {
  labels: { toggle: string; light: string; dark: string };
}) {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={() =>
        setTheme(resolvedTheme === "dark" ? "light" : "dark")
      }
      aria-label={labels.toggle}
      className="inline-flex size-9 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-primary/10 hover:text-primary"
    >
      <SunIcon className="hidden size-4.5 dark:block" aria-hidden="true" />
      <MoonIcon className="block size-4.5 dark:hidden" aria-hidden="true" />
    </button>
  );
}
