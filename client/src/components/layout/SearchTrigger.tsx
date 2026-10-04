"use client";

import { SearchIcon } from "lucide-react";
import { toast } from "sonner";

export function SearchTrigger({
  labels,
}: {
  labels: { label: string; comingSoon: string };
}) {
  return (
    <button
      type="button"
      onClick={() => toast(labels.comingSoon)}
      aria-label={labels.label}
      className="inline-flex size-9 cursor-pointer items-center justify-center text-foreground/80 transition-colors hover:bg-primary/10 hover:text-primary"
    >
      <SearchIcon className="size-4.5" aria-hidden="true" />
    </button>
  );
}
