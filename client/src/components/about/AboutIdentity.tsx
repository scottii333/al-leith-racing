import Image, { type StaticImageData } from "next/image";

import { CountUp } from "@/components/shared/CountUp";
import { Reveal } from "@/components/shared/Reveal";
import crest from "../../../public/leith-logo.png";

/**
 * "Who they are": a navy band with a photo and the crest, the stable's key facts
 * (ownership, racing names, crest, racing owner) and its numbers, which
 * count up as they come into view.
 */
export function AboutIdentity({
  eyebrow,
  heading,
  crestAlt,
  photo,
  facts,
  stats,
}: {
  eyebrow: string;
  heading: string;
  crestAlt: string;
  photo: { image: StaticImageData; alt: string };
  facts: { key: string; label: string; value: string }[];
  stats: { key: string; label: string; value: number; suffix?: string }[];
}) {
  return (
    <section
      aria-labelledby="about-identity"
      className="mt-24 bg-navy-900 text-beige-100 lg:mt-32 dark:border-y dark:border-beige-100/10 dark:bg-navy-950"
    >
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20">
          <Reveal>
            <p className="flex items-center gap-4 font-serif text-lg text-red-200 italic">
              {eyebrow}
              <span
                aria-hidden="true"
                className="h-px w-16 bg-current opacity-40"
              />
            </p>
            <h2
              id="about-identity"
              className="mt-5 font-serif text-4xl leading-[1.05] font-semibold tracking-tight text-balance text-beige-50 sm:text-5xl"
            >
              {heading}
            </h2>
            {/* The owner's photo, with the crest set over its corner. */}
            <div className="relative mt-10 max-w-sm pb-10">
              <div className="relative aspect-4/5 overflow-hidden bg-navy-800">
                <Image
                  src={photo.image}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 1024px) 384px, 90vw"
                  placeholder="blur"
                  className="object-cover"
                />
              </div>
              <div className="absolute end-0 bottom-0 flex size-24 items-center justify-center border-4 border-navy-900 bg-beige-50 p-2.5 shadow-xl shadow-black/30 sm:size-28 sm:ltr:translate-x-6 sm:rtl:-translate-x-6 dark:border-navy-950">
                <Image
                  src={crest}
                  alt={crestAlt}
                  sizes="112px"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          </Reveal>

          <Reveal delay={150}>
            <dl className="divide-y divide-beige-100/15 border-y border-beige-100/15">
              {facts.map((fact) => (
                <div
                  key={fact.key}
                  className="grid gap-1 py-5 sm:grid-cols-[11rem_1fr] sm:gap-6"
                >
                  <dt className="font-mono text-xs tracking-[0.15em] text-beige-100/60 uppercase sm:pt-1.5">
                    {fact.label}
                  </dt>
                  <dd className="font-serif text-xl text-pretty text-beige-50 sm:text-2xl">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>

            <dl className="mt-10 grid grid-cols-2 gap-px border border-beige-100/15 bg-beige-100/15 sm:grid-cols-3 lg:mt-14">
              {stats.map((stat) => (
                <div
                  key={stat.key}
                  className="flex flex-col bg-navy-900 p-5 last:col-span-2 sm:p-6 dark:bg-navy-950"
                >
                  <dt className="order-2 mt-2 text-sm text-beige-100/70">
                    {stat.label}
                  </dt>
                  <dd className="font-serif text-4xl font-semibold tracking-tight text-beige-50 tabular-nums sm:text-5xl">
                    <CountUp value={stat.value} suffix={stat.suffix} />
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
