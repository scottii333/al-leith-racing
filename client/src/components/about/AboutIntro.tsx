import Image, { type StaticImageData } from "next/image";

import { Breadcrumb } from "@/components/shared/Breadcrumb";

export function AboutIntro({
  breadcrumb,
  heading,
  lead,
  quote,
  image,
}: {
  breadcrumb: { label: string; home: string; about: string };
  heading: string;
  lead: string;
  quote: { text: string; name: string; context: string; imageAlt: string };
  image: StaticImageData;
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <Breadcrumb label={breadcrumb.label} home={breadcrumb.home} current={breadcrumb.about} />

      <div className="mt-10 grid gap-12 lg:mt-14 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
        <div>
          <h1 className="font-serif text-5xl leading-[0.98] font-semibold tracking-tight text-balance text-foreground sm:text-6xl lg:text-7xl">
            {heading}
          </h1>
          <p className="mt-8 max-w-[60ch] text-lg text-pretty text-foreground/80">
            {lead}
          </p>
        </div>

        <figure className="border-s-2 border-accent ps-6 lg:mb-1">
          <blockquote className="font-serif text-2xl leading-snug text-pretty text-foreground italic sm:text-[1.75rem]">
            <p>
              <q>{quote.text}</q>
            </p>
          </blockquote>
          <figcaption className="mt-5 text-sm">
            <span className="block font-semibold text-foreground">{quote.name}</span>
            <span className="mt-1 block text-pretty text-muted-foreground">
              {quote.context}
            </span>
          </figcaption>
        </figure>
      </div>

      <div className="relative mt-14 before:pointer-events-none before:absolute before:inset-0 before:border before:border-accent/50 ltr:before:translate-x-3 ltr:before:translate-y-3 rtl:before:-translate-x-3 rtl:before:translate-y-3 lg:mt-20">
        <div className="relative aspect-[4/3] overflow-hidden bg-navy-900/10 sm:aspect-[21/9]">
          <Image
            src={image}
            alt={quote.imageAlt}
            fill
            sizes="(min-width: 1152px) 1104px, 100vw"
            placeholder="blur"
            fetchPriority="high"
            loading="eager"
            className="object-cover object-center"
          />
        </div>
      </div>
    </section>
  );
}
