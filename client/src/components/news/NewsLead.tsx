import Image from "next/image";

import { CountryFlag } from "@/components/shared/Flags";
import { Reveal } from "@/components/shared/Reveal";
import type { RaceDay } from "@/lib/race-days";

/**
 * The newest race report, opened like a magazine spread: a large photo that
 * wipes up into view inside a thin offset frame, and the headline beside it.
 */
export function NewsLead({
  report,
  headline,
  labels,
}: {
  report: RaceDay;
  headline: string;
  labels: { latest: string; category: string };
}) {
  return (
    <article
      id={`report-${report.key}`}
      aria-labelledby={`report-${report.key}-heading`}
      className="mx-auto mt-16 grid max-w-6xl scroll-mt-28 items-center gap-10 px-4 sm:px-6 lg:mt-24 lg:grid-cols-[7fr_5fr] lg:gap-16 lg:px-8"
    >
      <Reveal className="group/reveal">
        <div className="relative">
          <span
            aria-hidden="true"
            className="absolute inset-0 translate-x-3 translate-y-3 border border-accent/60 motion-safe:transition-transform motion-safe:delay-700 motion-safe:duration-1000 group-data-[reveal=hidden]/reveal:translate-x-0 group-data-[reveal=hidden]/reveal:translate-y-0 rtl:-translate-x-3"
          />
          <div className="relative aspect-4/3 overflow-hidden bg-navy-900/10">
            <Image
              src={report.newsImage}
              alt={report.newsImageAlt}
              fill
              priority
              sizes="(min-width: 1024px) 640px, 92vw"
              placeholder="blur"
              className="object-cover [clip-path:inset(0_0_0_0)] motion-safe:transition-[clip-path,scale] motion-safe:duration-[1400ms] motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[reveal=hidden]/reveal:scale-110 group-data-[reveal=hidden]/reveal:[clip-path:inset(100%_0_0_0)]"
            />
          </div>
        </div>
      </Reveal>

      <Reveal delay={200}>
        <p className="font-serif text-lg text-accent italic">{labels.latest}</p>
        <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tracking-[0.15em] text-muted-foreground uppercase">
          <span className="font-sans font-semibold text-accent">
            {labels.category}
          </span>
          <span aria-hidden="true" className="h-px w-8 bg-accent/40" />
          <time dateTime={report.isoDate}>{report.date}</time>
        </p>
        <h2
          id={`report-${report.key}-heading`}
          className="mt-4 font-serif text-4xl leading-[1.05] font-semibold tracking-tight text-balance text-foreground sm:text-5xl"
        >
          {headline}
        </h2>
        <p className="mt-4 flex items-center gap-2 font-serif text-lg text-muted-foreground italic">
          <CountryFlag
            code={report.country}
            className="h-3 w-4.5 shrink-0 ring-1 ring-foreground/10"
          />
          {report.race} · {report.category}
        </p>
        <p className="mt-6 max-w-[52ch] text-base text-pretty text-foreground/80 sm:text-lg">
          {report.detail}
        </p>
      </Reveal>
    </article>
  );
}
