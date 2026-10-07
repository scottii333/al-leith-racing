import { ArrowRightIcon } from "lucide-react";
import Image, { type StaticImageData } from "next/image";

import { Reveal } from "@/components/shared/Reveal";
import { SiteLink } from "@/components/shared/SiteLink";

/**
 * "Work with the stable": the subjects the stable answers enquiries about,
 * each opening the contact form with that subject already chosen, and the
 * same reminder as the Terms of Use that nothing here is an offer.
 */
export function AboutEnquiries({
  heading,
  intro,
  note,
  photo,
  topics,
}: {
  heading: string;
  intro: string;
  note: string;
  photo: { image: StaticImageData; alt: string };
  topics: { key: string; label: string; href: string }[];
}) {
  return (
    <section
      aria-labelledby="about-enquiries"
      className="mx-auto mt-24 max-w-6xl px-4 sm:px-6 lg:mt-32 lg:px-8"
    >
      <div className="grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-20">
        <Reveal>
          <h2
            id="about-enquiries"
            className="font-serif text-4xl font-semibold tracking-tight text-foreground sm:text-5xl"
          >
            {heading}
          </h2>
          <p className="mt-4 max-w-[44ch] text-lg text-pretty text-muted-foreground">
            {intro}
          </p>
          <p className="mt-8 max-w-[52ch] border-s-2 border-accent/50 ps-4 text-sm text-pretty text-muted-foreground">
            {note}
          </p>
          <div className="relative mt-10 aspect-4/3 overflow-hidden bg-navy-900/10">
            <Image
              src={photo.image}
              alt={photo.alt}
              fill
              sizes="(min-width: 1024px) 420px, 92vw"
              placeholder="blur"
              className="object-cover"
            />
          </div>
        </Reveal>

        <Reveal delay={150}>
          <ul className="border-t border-foreground/20">
            {topics.map((topic) => (
              <li key={topic.key} className="border-b border-foreground/15">
                <SiteLink
                  href={topic.href}
                  className="group flex items-center justify-between gap-6 py-5 font-serif text-2xl text-foreground transition-colors outline-none hover:text-accent focus-visible:text-accent focus-visible:underline sm:text-3xl"
                >
                  {topic.label}
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="size-5 shrink-0 text-accent transition-transform duration-300 group-hover:translate-x-1.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-1.5"
                  />
                </SiteLink>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
