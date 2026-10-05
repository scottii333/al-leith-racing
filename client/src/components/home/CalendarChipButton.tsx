"use client";

import { toast } from "sonner";

import { cn } from "@/lib/utils";

export function CalendarChipButton({
  comingSoon,
  className,
  children,
}: {
  comingSoon: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => toast(comingSoon)}
      className={cn("cursor-pointer text-start", className)}
    >
      {children}
    </button>
  );
}
