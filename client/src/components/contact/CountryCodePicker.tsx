"use client";

import { Combobox } from "@base-ui/react/combobox";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";
import Image from "next/image";
import { useId, useMemo } from "react";

import { DIAL_CODES } from "@/lib/dial-codes";
import { cn } from "@/lib/utils";

type Option = { region: string; dial: string; name: string };

function Flag({ region, className }: { region: string; className?: string }) {
  return (
    <Image
      src={`/flags/${region.toLowerCase()}.svg`}
      alt=""
      width={28}
      height={20}
      unoptimized
      loading="lazy"
      className={cn(
        "h-5 w-7 shrink-0 border border-foreground/20 object-cover",
        className,
      )}
    />
  );
}

/**
 * Searchable country-code dropdown: flag + calling code on the field, a search
 * box and the full country list in the popup (the chosen country is pinned on
 * top). Square corners, like the rest of the site.
 */
export function CountryCodePicker({
  locale,
  value,
  onValueChange,
  labels,
  className,
}: {
  locale: string;
  value: string;
  onValueChange: (region: string) => void;
  labels: { trigger: string; search: string; empty: string };
  className?: string;
}) {
  const searchId = useId();

  const options = useMemo(() => {
    const names = new Intl.DisplayNames(locale, { type: "region" });
    return DIAL_CODES.map<Option>(({ region, dial }) => ({
      region,
      dial,
      name: names.of(region) ?? region,
    })).sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [locale]);

  const selected =
    options.find((option) => option.region === value) ?? options[0];
  const items = useMemo(
    () => [selected, ...options.filter((option) => option !== selected)],
    [options, selected],
  );

  return (
    <Combobox.Root<Option>
      items={items}
      value={selected}
      onValueChange={(option) => option && onValueChange(option.region)}
      itemToStringValue={(option) => option.region}
      isItemEqualToValue={(a, b) => a.region === b.region}
      itemToStringLabel={(option) => `${option.name} ${option.dial}`}
      filter={(option, query) => {
        const needle = query
          .trim()
          .toLocaleLowerCase(locale)
          .replace(/^\+/, "");
        if (!needle) return true;
        return (
          option.name.toLocaleLowerCase(locale).includes(needle) ||
          option.dial.replace("+", "").startsWith(needle) ||
          option.region.toLocaleLowerCase().startsWith(needle)
        );
      }}
    >
      <Combobox.Trigger
        aria-label={`${labels.trigger}: ${selected.name} ${selected.dial}`}
        className={cn(
          "flex h-10 shrink-0 cursor-pointer items-center gap-2 border border-navy-700 bg-background px-3 text-sm text-foreground transition-colors outline-none hover:border-navy-950 focus-visible:border-navy-950 focus-visible:ring-[3px] focus-visible:ring-navy-900/20 data-[popup-open]:border-navy-950 dark:border-navy-300 dark:hover:border-beige-100 dark:focus-visible:border-beige-100 dark:data-[popup-open]:border-beige-100",
          className,
        )}
      >
        <Flag region={selected.region} />
        <span dir="ltr" className="font-mono text-sm tabular-nums">
          {selected.dial}
        </span>
        <ChevronDownIcon
          className="size-4 text-muted-foreground"
          aria-hidden="true"
        />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={6} align="start" className="z-50">
          <Combobox.Popup className="w-[min(22rem,calc(100vw-2rem))] border border-navy-200 bg-background shadow-xl dark:border-navy-700 transition-[opacity,scale] duration-200 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
            <div className="m-2 flex items-center gap-2 border border-navy-700 px-3 transition-colors focus-within:border-navy-950 dark:border-navy-300 dark:focus-within:border-beige-100">
              <SearchIcon
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <Combobox.Input
                id={searchId}
                placeholder={labels.search}
                aria-label={labels.search}
                className="h-10 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
            </div>
            <Combobox.Empty className="px-4 pb-4 text-sm text-muted-foreground empty:hidden">
              {labels.empty}
            </Combobox.Empty>
            <Combobox.List className="max-h-72 overflow-y-auto overscroll-contain px-2 pb-2">
              {(option: Option, index: number) => (
                <Combobox.Item
                  key={option.region}
                  value={option}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 border border-transparent px-3 py-2.5 text-sm text-foreground outline-none data-[highlighted]:bg-navy-50 data-[selected]:border-navy-200 data-[selected]:bg-navy-50 dark:data-[highlighted]:bg-navy-800 dark:data-[selected]:border-navy-700 dark:data-[selected]:bg-navy-800",
                    index === 0 && "mb-1",
                  )}
                >
                  <Flag region={option.region} />
                  <span className="min-w-0 flex-1 truncate">{option.name}</span>
                  <span
                    dir="ltr"
                    className="font-mono text-xs text-muted-foreground tabular-nums"
                  >
                    {option.dial}
                  </span>
                  <span className="flex size-4 items-center justify-center text-primary">
                    <Combobox.ItemIndicator>
                      <CheckIcon className="size-4" aria-hidden="true" />
                    </Combobox.ItemIndicator>
                  </span>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
