"use client";

import { Toaster as SonnerToaster } from "sonner";
import type { CSSProperties } from "react";

export function Toaster() {
  return (
    <SonnerToaster
      theme="light"
      position="bottom-center"
      style={
        {
          "--normal-bg": "var(--beige-50)",
          "--normal-text": "var(--navy-900)",
          "--normal-border": "var(--navy-700)",
        } as CSSProperties
      }
    />
  );
}
