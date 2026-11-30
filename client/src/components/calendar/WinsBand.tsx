import { Reveal } from "@/components/shared/Reveal";
import { SiteLink } from "@/components/shared/SiteLink";

/**
 * The Calendar's one line about past wins. The wins themselves live on the
 * Achievements page, so this page is only about the races to come.
 */
export function WinsBand({
  count,
  heading,
  text,
  cta,
}: {
  count: string;
  heading: string;
  text: string;
  cta: string;
}) {
  return (
    <section
      aria-labelledby="calendar-wins"
      className="mx-auto mt-16 max-w-6xl px-4 sm:px-6 lg:mt-20 lg:px-8"
    >
      <Reveal className="grid items-center gap-x-8 gap-y-4 border border-accent/40 bg-beige-100/50 px-6 py-6 keep-light sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-8 dark:bg-beige-100">
        <p className="font-serif text-5xl leading-none font-semibold text-accent tabular-nums">
          {count}
        </p>
        <div>
          <h2
            id="calendar-wins"
            className="font-serif text-2xl font-semibold tracking-tight text-foreground"
          >
            {heading}
          </h2>
          <p className="mt-1 text-pretty text-muted-foreground">{text}</p>
        </div>
        <SiteLink
          href="/achievements"
          className="inline-flex h-11 shrink-0 items-center justify-self-start border border-primary px-6 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground sm:justify-self-end"
        >
          {cta}
        </SiteLink>
      </Reveal>
    </section>
  );
}
