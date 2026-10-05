"use client";

import { useEffect, useState } from "react";

// Set after the first page has appeared. The very first load is already
// covered by the starting-gate curtain, so fading the page in then only
// delays the hero photo (the LCP) without anyone seeing it. Later page
// changes in the same visit get the fade.
let hasNavigated = false;

export default function Template({ children }: { children: React.ReactNode }) {
  const [animate] = useState(() => hasNavigated);

  useEffect(() => {
    hasNavigated = true;
  }, []);

  return <div className={animate ? "page-transition" : undefined}>{children}</div>;
}
