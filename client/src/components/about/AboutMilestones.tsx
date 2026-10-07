import Image, { type StaticImageData } from "next/image";

import { Reveal } from "@/components/shared/Reveal";
import { SiteLink } from "@/components/shared/SiteLink";

type Milestone = {
  key: string;
  date: string;
  isoDate: string;
  year: string;
  title: string;
  text: string;
  href: string;
  image: StaticImageData;
  imageAlt: string;
};

/**
 * "Milestones": dated moments from the official results, oldest first, each
 * under that win's photo on a thin rule with a red dot. Every title opens
 * that win's card on the Achievements page.
 */
export function AboutMilestones({
  heading,
  intro,
  items,
}: {
  heading: string;
  intro: string;
  items: Milestone[];
}) {
  return (
    <section
      aria-labelledby="about-milestones"
      className="mx-auto mt-24 max-w-6xl px-4 sm:px-6 lg:mt-32 lg:px-8"
    >
      <Reveal>
        <h2
          id="about-milestones"
          className="font-serif text-4xl font-semibold tracking-tight text-foreground sm:text-5xl"
        >
          {heading}
        </h2>
        <p className="mt-4 max-w-[52ch] text-lg text-pretty text-muted-foreground">
          {intro}
        </p>
      </Reveal>

      <ol className="mt-14 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => (
          <li key={item.key}>
            <Reveal delay={(i % 3) * 120}>
              <div className="relative mb-8 aspect-4/3 overflow-hidden bg-navy-900/10">
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 336px, (min-width: 640px) 45vw, 92vw"
                  placeholder="blur"
                  className="object-cover"
                />
              </div>
              <div className="relative border-t border-foreground/20 pt-7">
                <span
                  aria-hidden="true"
                  className="absolute -top-[5px] start-0 size-2.5 rounded-full bg-accent ring-4 ring-background"
                />
                <span
                  aria-hidden="true"
                  className="block font-serif text-6xl leading-none font-semibold tracking-tight text-foreground/10 tabular-nums"
                >
                  {item.year}
                </span>
                <time
                  dateTime={item.isoDate}
                  className="mt-4 block font-mono text-xs tracking-[0.15em] text-accent uppercase"
                >
                  {item.date}
                </time>
                <h3 className="mt-2 font-serif text-2xl leading-snug font-semibold tracking-tight text-foreground">
                  <SiteLink
                    href={item.href}
                    className="outline-offset-4 transition-colors hover:text-accent"
                  >
                    {item.title}
                  </SiteLink>
                </h3>
                <p className="mt-2 text-pretty text-foreground/80">
                  {item.text}
                </p>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
