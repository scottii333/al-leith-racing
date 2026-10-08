import type { ReactNode } from "react";

import { CountUp } from "@/components/shared/CountUp";
import { Reveal } from "@/components/shared/Reveal";

export type SummaryItem = {
  key: string;
  value: number;
  title: string;
  text: ReactNode;
};

/**
 * Three big numbers under the page heading: wins in the UAE, wins in France
 * and the UK, and the countries the stable races from. The words and the
 * figures are given in `OWNER_RESULTS` and `achievementsPage.summary`.
 */
export function AchievementsSummary({
  label,
  items,
}: {
  label: string;
  items: SummaryItem[];
}) {
  return (
    <section
      aria-label={label}
      className="mx-auto mt-16 max-w-6xl px-4 sm:px-6 lg:mt-20 lg:px-8"
    >
      <Reveal>
        <dl className="grid gap-px border border-foreground/15 bg-foreground/15 md:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.key}
              className="flex flex-col bg-background p-6 sm:p-8"
            >
              <dd className="font-serif text-5xl font-semibold tracking-tight text-primary tabular-nums sm:text-6xl dark:text-foreground">
                <CountUp value={item.value} />
              </dd>
              <dt className="mt-3 font-serif text-xl font-semibold text-foreground">
                {item.title}
              </dt>
              <dd className="mt-2 text-base text-pretty text-foreground/75">
                {item.text}
              </dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  );
}
