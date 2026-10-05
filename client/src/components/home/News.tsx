import Image, { type StaticImageData } from "next/image";

import { Reveal } from "@/components/shared/Reveal";
import { ComingSoonButton } from "@/components/shared/ComingSoonButton";
import { SiteLink } from "@/components/shared/SiteLink";

export type NewsStory = {
  key: string;
  category: string;
  title: string;
  excerpt: string;
  date: string;
  isoDate: string;
  image: StaticImageData;
  alt: string;
};

export function News({
  eyebrow,
  heading,
  intro,
  cta,
  comingSoon,
  stories,
}: {
  eyebrow: string;
  heading: string;
  intro: string;
  cta: string;
  comingSoon: string;
  stories: NewsStory[];
}) {
  const [featured, ...rest] = stories;

  return (
    <section className="bg-background py-16 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="font-serif text-lg text-accent italic">{eyebrow}</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {heading}
            </h2>
            <p className="mt-3 max-w-xl text-base text-muted-foreground">
              {intro}
            </p>
          </div>
          <SiteLink
            href="/news"
            className="inline-flex h-11 shrink-0 items-center justify-center border border-primary px-6 text-sm font-semibold text-primary keep-light dark:bg-beige-50 dark:hover:bg-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            {cta}
          </SiteLink>
        </Reveal>

        <div className="mt-12 grid gap-6 lg:mt-16 lg:grid-cols-[7fr_5fr] lg:gap-8">
          <Reveal className="h-full">
            <article className="group relative border border-accent/40 bg-beige-100/50 p-2 keep-light dark:bg-beige-100 transition-colors duration-500 hover:border-accent focus-within:border-accent flex h-full flex-col">
              <div className="relative aspect-16/10 overflow-hidden bg-navy-800">
                <Image
                  src={featured.image}
                  alt={featured.alt}
                  fill
                  sizes="(min-width: 1024px) 700px, 92vw"
                  placeholder="blur"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col px-4 pt-6 pb-4 sm:px-6">
                <p className="flex items-center gap-3 font-mono text-xs tracking-[0.15em] text-muted-foreground uppercase">
                  <span className="font-sans font-semibold text-accent">
                    {featured.category}
                  </span>
                  <span aria-hidden="true" className="h-px w-8 bg-accent/40" />
                  <time dateTime={featured.isoDate}>{featured.date}</time>
                </p>
                <h3 className="mt-3 font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  <ComingSoonButton
                    comingSoon={comingSoon}
                    className="cursor-pointer text-start after:absolute after:inset-0 after:content-['']"
                  >
                    {featured.title}
                  </ComingSoonButton>
                </h3>
                <p className="mt-3 max-w-xl text-sm text-pretty text-foreground/80 sm:text-base">
                  {featured.excerpt}
                </p>
              </div>
            </article>
          </Reveal>

          <ul className="flex flex-col gap-6">
            {rest.map((story, i) => (
              <li key={story.key} className="flex-1">
                <Reveal delay={(i + 1) * 120} className="h-full">
                  <article className="group relative border border-accent/40 bg-beige-100/50 p-2 keep-light dark:bg-beige-100 transition-colors duration-500 hover:border-accent focus-within:border-accent flex h-full items-stretch gap-4">
                    <div className="relative aspect-square w-28 shrink-0 overflow-hidden bg-navy-800 sm:w-36">
                      <Image
                        src={story.image}
                        alt={story.alt}
                        fill
                        sizes="144px"
                        placeholder="blur"
                        className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
                      />
                    </div>
                    <div className="flex min-w-0 flex-col justify-center py-1 pe-2">
                      <p className="flex flex-col items-start gap-1 font-mono text-[11px] sm:flex-row sm:items-center sm:gap-2 tracking-[0.15em] text-muted-foreground uppercase">
                        <span className="font-sans font-semibold text-accent">
                          {story.category}
                        </span>
                        <time dateTime={story.isoDate}>{story.date}</time>
                      </p>
                      <h3 className="mt-2 font-serif text-lg leading-snug font-semibold tracking-tight text-foreground sm:text-xl">
                        <ComingSoonButton
                          comingSoon={comingSoon}
                          className="cursor-pointer text-start after:absolute after:inset-0 after:content-['']"
                        >
                          {story.title}
                        </ComingSoonButton>
                      </h3>
                    </div>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
