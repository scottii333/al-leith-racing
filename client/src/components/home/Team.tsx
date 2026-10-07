import Image, { type StaticImageData } from "next/image";

import { SiteLink } from "@/components/shared/SiteLink";
import { Reveal } from "@/components/shared/Reveal";
import { TeamRail } from "@/components/home/TeamRail";
import crest from "../../../public/leith-logo.png";

export type TeamMember = {
  key: string;
  /** Position in the rail, already formatted for the locale (e.g. "01"). */
  number: string;
  name: string;
  role: string;
  bio: string;
  image?: StaticImageData;
  alt?: string;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join(" ");
}

export function Team({
  eyebrow,
  heading,
  intro,
  cta,
  rail,
  members,
}: {
  eyebrow: string;
  heading: string;
  intro: string;
  cta: string;
  rail: { region: string; previous: string; next: string };
  members: TeamMember[];
}) {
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
            href="/team"
            className="inline-flex h-11 shrink-0 items-center justify-center border border-primary px-6 text-sm font-semibold text-primary keep-light dark:bg-beige-50 dark:hover:bg-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            {cta}
          </SiteLink>
        </Reveal>

        <TeamRail labels={rail}>
          {members.map((member) => (
            <li key={member.key} className="w-64 shrink-0 snap-start sm:w-72">
              <article className="group relative flex h-full flex-col border border-accent/40 bg-beige-100/50 p-2 transition-colors duration-500 focus-within:border-accent hover:border-accent keep-light dark:bg-beige-100">
                <div className="relative aspect-4/5 overflow-hidden bg-navy-800">
                  {member.image ? (
                    <Image
                      src={member.image}
                      alt={member.alt ?? ""}
                      fill
                      sizes="(min-width: 640px) 288px, 256px"
                      placeholder="blur"
                      className="object-cover object-center motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex size-full flex-col items-center justify-center gap-3 text-beige-100"
                    >
                      <span className="font-serif text-6xl italic">
                        {initials(member.name)}
                      </span>
                      <span className="flex size-11 items-center justify-center bg-beige-50 p-1.5">
                        <Image
                          src={crest}
                          alt=""
                          sizes="44px"
                          className="size-full object-contain"
                        />
                      </span>
                    </div>
                  )}
                  <span
                    dir="ltr"
                    className="absolute start-0 top-0 bg-navy-900 px-3 py-1.5 font-mono text-xs tracking-[0.2em] text-beige-100"
                  >
                    {member.number}
                  </span>
                </div>
                <div className="flex flex-1 flex-col px-3 pt-5 pb-4">
                  <p className="font-sans text-xs font-semibold tracking-[0.15em] text-accent uppercase">
                    {member.role}
                  </p>
                  <h3 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-foreground">
                    <SiteLink
                      href={`/team#${member.key}`}
                      className="text-start after:absolute after:inset-0 after:content-['']"
                    >
                      {member.name}
                    </SiteLink>
                  </h3>
                  <p className="mt-3 text-sm text-pretty text-foreground/80">
                    {member.bio}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-2 h-0.5 origin-left bg-accent motion-safe:transition-transform motion-safe:duration-500 scale-x-0 group-hover:scale-x-100 group-focus-within:scale-x-100 rtl:origin-right"
                />
              </article>
            </li>
          ))}
        </TeamRail>
      </div>
    </section>
  );
}
