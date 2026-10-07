import { ArrowRightIcon } from "lucide-react";
import Image, { type StaticImageData } from "next/image";

import { Reveal } from "@/components/shared/Reveal";
import { SiteLink } from "@/components/shared/SiteLink";

type WorkItem = {
  key: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  image: StaticImageData;
  imageAlt: string;
};

/**
 * "What the stable does": four numbered parts of the stable's work, each with
 * a photo, set in a two-by-two grid divided by hairlines, each leading to the
 * page that shows it.
 */
export function AboutWork({
  heading,
  intro,
  items,
}: {
  heading: string;
  intro: string;
  items: WorkItem[];
}) {
  return (
    <section
      aria-labelledby="about-work"
      className="mx-auto mt-24 max-w-6xl px-4 sm:px-6 lg:mt-32 lg:px-8"
    >
      <Reveal>
        <h2
          id="about-work"
          className="font-serif text-4xl font-semibold tracking-tight text-foreground sm:text-5xl"
        >
          {heading}
        </h2>
        <p className="mt-4 max-w-[52ch] text-lg text-pretty text-muted-foreground">
          {intro}
        </p>
      </Reveal>

      <ol className="mt-12 grid border-t border-foreground/20 md:grid-cols-2">
        {items.map((item, i) => (
          <li
            key={item.key}
            className="border-b border-foreground/15 md:odd:border-e md:odd:pe-10 md:even:ps-10"
          >
            <Reveal
              delay={(i % 2) * 120}
              className="flex h-full flex-col py-10"
            >
              <div className="group/photo relative mb-7 aspect-16/10 overflow-hidden bg-navy-900/10">
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  sizes="(min-width: 1152px) 512px, (min-width: 768px) 45vw, 92vw"
                  placeholder="blur"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover/photo:scale-105"
                />
              </div>
              <span
                aria-hidden="true"
                className="font-serif text-xl text-accent italic tabular-nums"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-foreground">
                {item.title}
              </h3>
              <p className="mt-3 max-w-[48ch] text-pretty text-foreground/80">
                {item.text}
              </p>
              <SiteLink
                href={item.href}
                className="group mt-auto inline-flex items-center gap-2 self-start pt-7 text-sm font-semibold text-accent outline-offset-4 transition-colors hover:text-foreground"
              >
                {item.cta}
                <ArrowRightIcon
                  aria-hidden="true"
                  className="size-4 transition-transform duration-300 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1"
                />
              </SiteLink>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
