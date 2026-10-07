import { ArrowDownIcon } from "lucide-react";
import Image, { type StaticImageData } from "next/image";

import { Reveal } from "@/components/shared/Reveal";

type Photo = { image: StaticImageData };

/**
 * The top of the Leith Jumping page: the name set very large on the left and
 * a collage of three photographs on the right, overlapping at different
 * heights inside thin frames. The photographs are repeated in the gallery
 * below with their descriptions, so here they are decoration only.
 */
export function LeithJumpingHero({
  eyebrow,
  heading,
  lead,
  cta,
  count,
  photos,
}: {
  eyebrow: string;
  heading: string;
  lead: string;
  cta: string;
  /** "8 photographs", already worded. */
  count: string;
  /** Tall, wide, small — in that order. */
  photos: [Photo, Photo, Photo];
}) {
  const [tall, wide, small] = photos;
  const words = heading.split(" ");

  return (
    <section className="relative isolate overflow-hidden bg-navy-900 text-beige-100">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 pt-16 pb-16 sm:px-6 lg:min-h-[88svh] lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pt-20 lg:pb-20">
        <Reveal className="lg:col-span-5">
          <p className="flex items-center gap-4 font-serif text-lg text-red-200 italic">
            {eyebrow}
            <span
              aria-hidden="true"
              className="h-px w-16 bg-current opacity-40"
            />
          </p>
          <h1 className="mt-5 font-serif text-5xl leading-[0.92] min-[360px]:text-6xl font-semibold tracking-tight sm:text-7xl lg:text-7xl xl:text-8xl">
            {words.map((word) => (
              <span key={word} className="block">
                {word}
              </span>
            ))}
          </h1>
          <p className="mt-8 max-w-[40ch] text-lg text-pretty text-beige-100/80">
            {lead}
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <a
              href="#gallery"
              className="group inline-flex h-12 items-center justify-center gap-3 bg-beige-50 px-7 text-sm font-semibold text-navy-900 transition-colors hover:bg-beige-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beige-50"
            >
              {cta}
              <ArrowDownIcon
                className="size-4 transition-transform duration-300 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </a>
            <p className="font-mono text-xs tracking-[0.2em] text-beige-100/60 uppercase">
              {count}
            </p>
          </div>
        </Reveal>

        <div className="relative mx-auto aspect-square w-full max-w-md sm:max-w-xl lg:col-span-7 lg:aspect-[6/5] lg:max-w-none">
          <Reveal
            delay={150}
            className="absolute end-[4%] top-0 w-[50%] before:pointer-events-none before:absolute before:inset-0 before:border before:border-beige-50/40 ltr:before:translate-x-3 ltr:before:translate-y-3 rtl:before:-translate-x-3 rtl:before:translate-y-3"
          >
            <div className="relative aspect-3/4 overflow-hidden bg-navy-800">
              <Image
                src={tall.image}
                alt=""
                aria-hidden="true"
                fill
                sizes="(min-width: 1024px) 420px, 50vw"
                placeholder="blur"
                fetchPriority="high"
                loading="eager"
                className="object-cover"
              />
            </div>
          </Reveal>

          <Reveal
            delay={300}
            className="absolute start-0 top-[22%] z-10 w-[56%]"
          >
            <div className="relative aspect-3/2 overflow-hidden border-4 border-navy-900 bg-navy-800 shadow-2xl shadow-black/40">
              <Image
                src={wide.image}
                alt=""
                aria-hidden="true"
                fill
                sizes="(min-width: 1024px) 460px, 56vw"
                placeholder="blur"
                loading="eager"
                className="object-cover"
              />
            </div>
          </Reveal>

          <Reveal
            delay={450}
            className="absolute start-[26%] bottom-0 z-20 w-[38%]"
          >
            <div className="relative aspect-4/3 overflow-hidden border-4 border-navy-900 bg-navy-800 shadow-2xl shadow-black/40">
              <Image
                src={small.image}
                alt=""
                aria-hidden="true"
                fill
                sizes="(min-width: 1024px) 320px, 38vw"
                placeholder="blur"
                className="object-cover"
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
