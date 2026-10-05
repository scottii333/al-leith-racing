"use client";

import { SearchIcon } from "lucide-react";
import { useState } from "react";

import { SiteLink } from "@/components/shared/SiteLink";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type SearchItem = { href: string; label: string };

export function SearchTrigger({
  items,
  labels,
}: {
  items: SearchItem[];
  labels: {
    label: string;
    title: string;
    description: string;
    placeholder: string;
    pages: string;
    noResults: string;
    close: string;
  };
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const needle = query.trim().toLocaleLowerCase();
  const results = items.filter((item) =>
    item.label.toLocaleLowerCase().includes(needle),
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <DialogTrigger
        aria-label={labels.label}
        className="inline-flex size-9 cursor-pointer items-center justify-center text-foreground/80 transition-colors hover:bg-primary/10 hover:text-primary"
      >
        <SearchIcon className="size-4.5" aria-hidden="true" />
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogTitle>{labels.title}</DialogTitle>
        <DialogDescription>{labels.description}</DialogDescription>

        <div className="mt-5 flex items-center gap-3 border border-accent/40 px-4 transition-colors focus-within:border-accent">
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && results[0]) {
                document
                  .querySelector<HTMLAnchorElement>("[data-search-result]")
                  ?.click();
              }
            }}
            placeholder={labels.placeholder}
            aria-label={labels.placeholder}
            className="h-12 w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>

        <p className="mt-6 font-mono text-[11px] tracking-[0.15em] text-accent uppercase">
          {labels.pages}
        </p>
        {results.length === 0 ? (
          <p role="status" className="mt-3 text-sm text-muted-foreground">
            {labels.noResults}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-accent/20 border-y border-accent/20">
            {results.map((item) => (
              <li key={item.href}>
                <SiteLink
                  href={item.href}
                  data-search-result
                  onClick={() => setOpen(false)}
                  className="block py-3 font-serif text-lg text-foreground transition-colors hover:text-accent focus-visible:text-accent"
                >
                  {item.label}
                </SiteLink>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex justify-end">
          <DialogClose className="inline-flex h-11 cursor-pointer items-center justify-center border border-accent/40 bg-accent/10 px-6 text-sm font-semibold text-accent transition-colors hover:bg-accent/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-red-400">
            {labels.close}
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
