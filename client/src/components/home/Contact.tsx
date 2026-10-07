import Image, { type StaticImageData } from "next/image";
import type { ComponentProps } from "react";

import { ContactChannels } from "@/components/contact/ContactChannels";
import { Reveal } from "@/components/shared/Reveal";
import { SiteLink } from "@/components/shared/SiteLink";

export function Contact({
  eyebrow,
  heading,
  intro,
  whatsapp,
  socials,
  followHint,
  openInNewTab,
  reply,
  visit,
}: {
  eyebrow: string;
  heading: string;
  intro: string;
  whatsapp: { label: string; hint: string };
  socials: ComponentProps<typeof ContactChannels>["socials"];
  followHint: string;
  openInNewTab: string;
  reply: string;
  visit: {
    title: string;
    text: string;
    cta: string;
    image: StaticImageData;
    alt: string;
  };
}) {
  return (
    <section className="bg-background py-16 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal className="min-w-0">
            <p className="font-serif text-lg text-accent italic">{eyebrow}</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {heading}
            </h2>
            <p className="mt-3 max-w-xl text-base text-muted-foreground">
              {intro}
            </p>

            <ContactChannels
              className="mt-8"
              whatsapp={whatsapp}
              socials={socials}
              followHint={followHint}
              openInNewTab={openInNewTab}
            />

            <p className="mt-6 flex items-center gap-3 font-mono text-xs tracking-wide text-muted-foreground">
              <span aria-hidden="true" className="h-px w-8 bg-accent/40" />
              {reply}
            </p>
          </Reveal>

          <Reveal delay={150} className="h-full">
            <article className="relative flex h-full flex-col border border-accent/40 bg-beige-100/50 p-2 keep-light dark:bg-beige-100">
              <div className="relative aspect-4/3 min-h-56 flex-1 overflow-hidden bg-navy-800">
                <Image
                  src={visit.image}
                  alt={visit.alt}
                  fill
                  sizes="(min-width: 1024px) 560px, 92vw"
                  placeholder="blur"
                  className="object-cover"
                />
              </div>
              <div className="px-4 pt-6 pb-4 sm:px-6">
                <h3 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
                  {visit.title}
                </h3>
                <p className="mt-2 max-w-md text-sm text-pretty text-foreground/80">
                  {visit.text}
                </p>
                <SiteLink
                  href="/contact"
                  className="mt-5 inline-flex h-11 items-center justify-center border border-primary px-6 text-sm font-semibold text-primary keep-light dark:bg-beige-50 dark:hover:bg-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  {visit.cta}
                </SiteLink>
              </div>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
