import { ViewTransition } from "react";

/**
 * Re-created on every page change, so each navigation hands the old page
 * (exit) and the new page (enter) to the browser's View Transitions API: the
 * old content fades out while the new content rises in (CSS in globals.css,
 * `page-out` / `page-in`). Nothing animates on the very first load, where the
 * starting gate covers the screen. Browsers without View Transitions simply
 * swap pages instantly.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
