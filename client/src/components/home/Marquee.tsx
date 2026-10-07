import { ChessKnightIcon, NewspaperIcon, TrophyIcon } from "lucide-react";

import { CountryFlag, type CountryCode } from "./Flags";

const ITEM_COUNT = 50;
const SECONDS_PER_ITEM = 4;

/** The little pictures a marquee line can start with, besides a country's flag. */
const ICONS = {
  /** The chess knight — the site's sign for a horse. */
  horse: ChessKnightIcon,
  trophy: TrophyIcon,
  news: NewspaperIcon,
};

/** One line of the marquee: plain text, or text with a country's flag or a small picture in front. */
export type MarqueeItem =
  string | { label: string; country?: CountryCode; icon?: keyof typeof ICONS };

/** `compact` drops the generous spacing above and below, for use inside a page. */
export function Marquee({
  label,
  items,
  compact = false,
}: {
  label: string;
  items: MarqueeItem[];
  compact?: boolean;
}) {
  const sequence = Array.from(
    { length: ITEM_COUNT },
    (_, i) => items[i % items.length],
  );

  return (
    <section
      aria-label={label}
      className={compact ? "bg-background" : "bg-background py-16 sm:py-20"}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden py-6 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] sm:py-8">
          <div
            style={{ animationDuration: `${ITEM_COUNT * SECONDS_PER_ITEM}s` }}
            className="flex w-max motion-safe:animate-[marquee_linear_infinite] rtl:[--marquee-direction:1]"
          >
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                aria-hidden={copy === 1 ? true : undefined}
                className="flex shrink-0 items-center gap-10 pe-10 sm:gap-14 sm:pe-14"
              >
                {sequence.map((item, i) => (
                  <li
                    key={i}
                    aria-hidden={
                      copy === 0 && i >= items.length ? true : undefined
                    }
                    className="flex items-center gap-10 sm:gap-14"
                  >
                    <span className="flex items-center gap-3 font-serif text-lg whitespace-nowrap text-navy-800 italic sm:gap-4 sm:text-xl lg:text-2xl dark:text-beige-100">
                      {typeof item !== "string" && item.country && (
                        <CountryFlag
                          code={item.country}
                          className="h-4 w-6 shrink-0 ring-1 ring-foreground/15 sm:h-5 sm:w-7.5"
                        />
                      )}
                      {typeof item !== "string" &&
                        item.icon &&
                        (() => {
                          const Icon = ICONS[item.icon];
                          return (
                            <Icon
                              aria-hidden="true"
                              strokeWidth={1.75}
                              className="size-5 shrink-0 text-accent not-italic sm:size-6"
                            />
                          );
                        })()}
                      {typeof item === "string" ? item : item.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className="size-1 rotate-45 bg-primary/50 sm:size-1.5"
                    />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
