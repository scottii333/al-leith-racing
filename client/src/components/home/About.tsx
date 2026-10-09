import Image from "next/image";

import { SiteLink } from "@/components/shared/SiteLink";
import { CountUp } from "@/components/shared/CountUp";
import { Reveal } from "@/components/shared/Reveal";

import presentation from "../../../public/images/stable/abu-dhabi-trophy-presentation.jpg";
import gallop from "../../../public/images/stable/chestnut-racehorse-gallop.jpg";

export type AboutStat = { value: number; label: string; suffix?: string };

export function About({
  eyebrow,
  heading,
  paragraphs,
  cta,
  stats,
  images,
}: {
  eyebrow: string;
  heading: string;
  paragraphs: string[];
  cta: string;
  stats: AboutStat[];
  images: { main: string; secondary: string; mainCaption: string };
}) {
  return (
    <section className="bg-background py-16 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <p className="font-serif text-lg text-accent italic">{eyebrow}</p>
            <h2 className="mt-4 font-serif text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-foreground sm:text-5xl">
              {heading}
            </h2>
            <div className="mt-6 space-y-4 text-base text-pretty text-foreground/80">
              {paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <SiteLink
              href="/about"
              className="keep-light mt-8 inline-flex h-12 items-center justify-center bg-primary px-7 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {cta}
            </SiteLink>

            <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-accent/30 pt-6 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="flex flex-col">
                  <dt className="order-2 mt-1 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
                    {stat.label}
                  </dt>
                  <dd className="font-serif text-4xl font-semibold tracking-tight text-foreground tabular-nums">
                    <CountUp value={stat.value} suffix={stat.suffix} />
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <Reveal delay={150} className="relative pb-10 ps-0 sm:pb-12 sm:ps-10">
            <div className="relative before:pointer-events-none before:absolute before:inset-0 before:border before:border-accent/50 ltr:before:translate-x-3 ltr:before:translate-y-3 rtl:before:-translate-x-3 rtl:before:translate-y-3">
              <div className="relative aspect-4/5 overflow-hidden bg-navy-900/10">
                <Image
                  src={presentation}
                  alt={images.main}
                  fill
                  sizes="(min-width: 1024px) 560px, 90vw"
                  placeholder="blur"
                  className="object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-navy-950/70 to-transparent"
                />
                <p className="absolute end-5 bottom-4 max-w-[55%] text-end font-serif text-lg text-beige-50 italic sm:max-w-[48%]">
                  {images.mainCaption}
                </p>
              </div>
            </div>
            <div className="absolute start-0 bottom-0 hidden aspect-4/3 w-2/5 overflow-hidden border-4 border-background bg-navy-900/10 shadow-lg sm:block">
              <Image
                src={gallop}
                alt={images.secondary}
                fill
                sizes="240px"
                placeholder="blur"
                className="object-cover object-center"
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
