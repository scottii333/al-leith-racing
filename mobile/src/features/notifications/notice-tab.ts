import type { Href } from 'expo-router';

/** The tab a notice opens as a whole, such as `(races)` for its list; undefined for a page inside a tab. */
export function tabOfList(href: Href): `(${string})` | undefined {
  const tab = /^\/members\/\((\w+)\)\/\1$/.exec(String(href))?.[1];
  return tab ? `(${tab})` : undefined;
}
