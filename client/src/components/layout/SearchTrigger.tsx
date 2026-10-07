"use client";

import { SearchIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Fragment, useEffect, useMemo, useState } from "react";

import { SiteLink } from "@/components/shared/SiteLink";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  matchRanges,
  prepareEntries,
  searchEntries,
  type SearchEntry,
  type SearchResults,
} from "@/lib/search-match";

export type SearchItem = { href: string; label: string };

// The index is fetched once per language, the first time search is wanted.
const indexes = new Map<string, Promise<SearchEntry[]>>();
function loadIndex(locale: string) {
  let index = indexes.get(locale);
  if (!index) {
    index = fetch(`/api/search/${locale}`)
      .then((response) => {
        if (!response.ok) throw new Error(`Search index: ${response.status}`);
        return response.json() as Promise<SearchEntry[]>;
      })
      .catch(() => {
        indexes.delete(locale);
        return [];
      });
    indexes.set(locale, index);
  }
  return index;
}

/** The title with the typed words picked out. */
function Highlighted({ text, query }: { text: string; query: string }) {
  const ranges = matchRanges(text, query);
  if (ranges.length === 0) return text;
  const parts: React.ReactNode[] = [];
  let at = 0;
  ranges.forEach(([start, end], i) => {
    parts.push(text.slice(at, start));
    parts.push(
      <mark key={i} className="bg-accent/15 text-inherit">
        {text.slice(start, end)}
      </mark>,
    );
    at = end;
  });
  parts.push(text.slice(at));
  return parts;
}

/**
 * The header's search: one window that opens on the latest race reports
 * and, as you type, finds pages, race reports, wins, team members and
 * horses. Each result opens the exact spot on its page.
 */
export function SearchTrigger({
  pages,
  variant = "icon",
}: {
  pages: SearchItem[];
  /** An icon button in the header, or a labelled row in the phone menu. */
  variant?: "icon" | "menu";
}) {
  const t = useTranslations("search");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [content, setContent] = useState<SearchEntry[] | null>(null);

  useEffect(() => {
    if (!open || content) return;
    let current = true;
    loadIndex(locale).then((entries) => current && setContent(entries));
    return () => {
      current = false;
    };
  }, [open, content, locale]);

  const prepared = useMemo(
    () =>
      prepareEntries([
        ...pages.map((page) => ({
          group: "pages" as const,
          href: page.href,
          title: page.label,
        })),
        ...(content ?? []),
      ]),
    [pages, content],
  );

  const typed = query.trim() !== "";
  // Before anything is typed: the latest race reports (the index is newest first).
  const results: SearchResults = typed
    ? searchEntries(prepared, query)
    : [
        {
          group: "news" as const,
          entries: (content ?? [])
            .filter((entry) => entry.group === "news")
            .slice(0, 5),
        },
      ].filter((result) => result.entries.length > 0);
  const count = results.reduce((sum, group) => sum + group.entries.length, 0);
  const loading = content === null;

  const focusResult = (from: Element | null, step: 1 | -1) => {
    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>("[data-search-result]"),
    );
    const next = links[links.indexOf(from as HTMLAnchorElement) + step];
    if (next) next.focus();
    else if (step === -1) document.getElementById("site-search")?.focus();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <DialogTrigger
        aria-label={variant === "icon" ? t("label") : undefined}
        // Start fetching the index as soon as search looks likely.
        onPointerEnter={() => void loadIndex(locale)}
        onFocus={() => void loadIndex(locale)}
        className={
          variant === "icon"
            ? "inline-flex size-9 cursor-pointer items-center justify-center text-foreground/80 transition-colors hover:bg-primary/10 hover:text-primary"
            : "flex min-h-11 w-full cursor-pointer items-center gap-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:text-primary"
        }
      >
        <SearchIcon className="size-4.5 shrink-0" aria-hidden="true" />
        {variant === "menu" && t("label")}
      </DialogTrigger>
      <DialogContent className="flex max-h-[80svh] max-w-3xl flex-col">
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>

        <div className="mt-5 flex shrink-0 items-center gap-3 border border-accent/40 px-4 transition-colors focus-within:border-accent">
          <SearchIcon
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="site-search"
            type="search"
            autoFocus
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                document
                  .querySelector<HTMLAnchorElement>("[data-search-result]")
                  ?.click();
              } else if (event.key === "ArrowDown") {
                event.preventDefault();
                focusResult(null, 1);
              }
            }}
            placeholder={t("placeholder")}
            aria-label={t("placeholder")}
            aria-describedby="site-search-status"
            className="h-12 w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>

        <p id="site-search-status" role="status" className="sr-only">
          {typed && !loading ? t("results", { count }) : ""}
        </p>

        <div
          className="-mx-2 mt-4 min-h-0 flex-1 overflow-y-auto px-2"
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              focusResult(
                event.target as Element,
                event.key === "ArrowDown" ? 1 : -1,
              );
            }
          }}
        >
          {results.map(({ group, entries }) => (
            <Fragment key={group}>
              <h3
                id={`search-group-${group}`}
                className="mt-4 font-mono text-[11px] tracking-[0.15em] text-accent uppercase first:mt-2"
              >
                {typed ? t(`groups.${group}`) : t("latest")}
              </h3>
              <ul
                aria-labelledby={`search-group-${group}`}
                className="mt-2 divide-y divide-accent/20 border-y border-accent/20"
              >
                {entries.map((entry) => (
                  <li key={entry.href + entry.title}>
                    <SiteLink
                      href={entry.href}
                      data-search-result
                      onClick={() => setOpen(false)}
                      className="group block py-3 transition-colors outline-none focus-visible:bg-accent/6"
                    >
                      <span className="block font-serif text-lg text-foreground transition-colors group-hover:text-accent group-focus-visible:text-accent">
                        <Highlighted text={entry.title} query={query} />
                      </span>
                      {entry.subtitle && (
                        <span className="mt-0.5 block text-sm text-muted-foreground">
                          {entry.subtitle}
                        </span>
                      )}
                    </SiteLink>
                  </li>
                ))}
              </ul>
            </Fragment>
          ))}

          {loading && count === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              {typed ? t("loading") : t("loadingLatest")}
            </p>
          ) : (
            count === 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                {t("noResults")}
              </p>
            )
          )}
        </div>

        <div className="mt-6 flex shrink-0 justify-end">
          <DialogClose className="inline-flex h-11 cursor-pointer items-center justify-center border border-accent/40 bg-accent/10 px-6 text-sm font-semibold text-accent transition-colors hover:bg-accent/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            {t("close")}
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
