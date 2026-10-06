import Image, { type StaticImageData } from "next/image";

import { ComingSoonButton } from "@/components/shared/ComingSoonButton";
import { Reveal } from "@/components/shared/Reveal";

/**
 * The homepage's Leith Jumping feature: a band in the footer's navy with the name in large
 * type on one side and a photo running off the edge of the screen on the
 * other. Its own page is still to come, so the button shows the "coming
 * soon" message for now.
 */
export function LeithJumping({
  eyebrow,
  heading,
  text,
  cta,
  comingSoon,
  image,
  imageAlt,
}: {
  eyebrow: string;
  heading: string;
  text: string;
  cta: string;
  comingSoon: string;
  image: StaticImageData;
  imageAlt: string;
}) {
  return (
    <section
      aria-labelledby="leith-jumping-heading"
      className="grid overflow-hidden border-y border-navy-800 bg-navy-900 text-beige-100 lg:grid-cols-2"
    >
      {/* Text: lines up with the rest of the page's content column. */}
      <Reveal className="group/reveal flex flex-col justify-center px-4 py-16 sm:px-6 sm:py-20 lg:ps-[max(2rem,calc((100vw-72rem)/2+2rem))] lg:pe-16 lg:py-28">
        <p className="flex items-center gap-4 font-serif text-lg text-red-200 italic">
          {eyebrow}
          <span
            aria-hidden="true"
            className="h-px w-16 bg-current opacity-40"
          />
        </p>
        <h2
          id="leith-jumping-heading"
          className="mt-4 font-serif text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl"
        >
          {heading}
        </h2>
        <p className="mt-6 max-w-[40ch] text-lg text-pretty opacity-80">
          {text}
        </p>
        <div className="mt-9">
          <ComingSoonButton
            comingSoon={comingSoon}
            className="group inline-flex h-12 items-center justify-center gap-3 bg-beige-50 px-7 text-sm font-semibold text-navy-900 transition-colors hover:bg-beige-200"
          >
            {cta}
            <span
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
            >
              →
            </span>
          </ComingSoonButton>
        </div>
      </Reveal>

      {/* Photo: runs to the edge of the screen, with a slow settle as it appears. */}
      <Reveal
        margin="0px 0px -8% 0px"
        className="group/reveal relative aspect-4/3 overflow-hidden sm:aspect-16/10 lg:aspect-auto lg:min-h-136"
      >
        <Image
          src={image}
          alt={imageAlt}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          placeholder="blur"
          className="object-cover motion-safe:transition-[scale,opacity] motion-safe:duration-[1600ms] motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[reveal=hidden]/reveal:scale-110 group-data-[reveal=hidden]/reveal:opacity-0"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-navy-950/60 via-transparent to-transparent lg:bg-linear-to-r lg:from-navy-950/40"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 border border-beige-50/40 sm:inset-6"
        />
        <span className="absolute start-6 bottom-6 font-mono text-[11px] tracking-[0.2em] text-beige-50 uppercase sm:start-9 sm:bottom-9">
          {heading}
        </span>
      </Reveal>
    </section>
  );
}
