/**
 * The site search's matching, shared by the index (built on the server) and
 * the search window (in the browser). Nothing here touches the network.
 */

export const SEARCH_GROUPS = [
  "pages",
  "news",
  "achievements",
  "team",
  "horses",
] as const;

export type SearchGroup = (typeof SEARCH_GROUPS)[number];

export type SearchEntry = {
  group: SearchGroup;
  /** A site path, with an anchor when the result is part of a page ("/team#burke"). */
  href: string;
  title: string;
  subtitle?: string;
  /** Extra words that should find this result but aren't shown. */
  keywords?: string;
};

/**
 * Lower-case, accents off ("Jérôme" → "jerome"), Arabic vowel marks and
 * letter variants folded ("أحمد" → "احمد"), curly apostrophes made straight —
 * so a search finds a name however it is typed.
 */
export function foldText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[ٱأإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[’‘`]/g, "'")
    .toLocaleLowerCase();
}

export function searchTokens(query: string): string[] {
  return foldText(query).split(/\s+/).filter(Boolean);
}

type Prepared = SearchEntry & { foldedTitle: string; haystack: string };

/** Folds every entry once, so each keystroke only compares strings. */
export function prepareEntries(entries: SearchEntry[]): Prepared[] {
  return entries.map((entry) => {
    const foldedTitle = foldText(entry.title);
    return {
      ...entry,
      foldedTitle,
      haystack: [foldedTitle, entry.subtitle, entry.keywords]
        .filter(Boolean)
        .map((part) => foldText(part!))
        .join(" "),
    };
  });
}

/** Every word typed must appear; results in the title rank first. */
function score(entry: Prepared, tokens: string[], phrase: string): number {
  if (!tokens.every((token) => entry.haystack.includes(token))) return -1;
  if (entry.foldedTitle.startsWith(phrase)) return 4;
  const words = entry.foldedTitle.split(/[\s\-·']+/);
  if (tokens.every((token) => words.some((word) => word.startsWith(token)))) {
    return 3;
  }
  if (tokens.every((token) => entry.foldedTitle.includes(token))) return 2;
  return 1;
}

export type SearchResults = { group: SearchGroup; entries: SearchEntry[] }[];

/** The matches, grouped in `SEARCH_GROUPS` order, best first, at most `perGroup` each. */
export function searchEntries(
  entries: Prepared[],
  query: string,
  perGroup = 5,
): SearchResults {
  const tokens = searchTokens(query);
  if (tokens.length === 0) return [];
  const phrase = tokens.join(" ");
  const scored = entries
    .map((entry, index) => ({
      entry,
      index,
      score: score(entry, tokens, phrase),
    }))
    .filter((hit) => hit.score >= 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  return SEARCH_GROUPS.map((group) => ({
    group,
    entries: scored
      .filter((hit) => hit.entry.group === group)
      .slice(0, perGroup)
      .map(({ entry: { group, href, title, subtitle } }) => ({
        group,
        href,
        title,
        subtitle,
      })),
  })).filter((result) => result.entries.length > 0);
}

/**
 * Where the typed words appear in `text`, as [start, end) ranges of the
 * original string — found in the folded text, then mapped back, so "jerome"
 * highlights "Jérôme".
 */
export function matchRanges(text: string, query: string): [number, number][] {
  const tokens = searchTokens(query);
  if (tokens.length === 0) return [];
  let folded = "";
  const starts: number[] = [];
  const ends: number[] = [];
  for (let i = 0; i < text.length;) {
    const char = String.fromCodePoint(text.codePointAt(i)!);
    for (const unit of foldText(char)) {
      folded += unit;
      starts.push(i);
      ends.push(i + char.length);
    }
    i += char.length;
  }
  const ranges: [number, number][] = [];
  for (const token of tokens) {
    for (
      let at = folded.indexOf(token);
      at !== -1;
      at = folded.indexOf(token, at + token.length)
    ) {
      ranges.push([starts[at], ends[at + token.length - 1]]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
  }
  return merged;
}
