import { SiteLink } from "@/components/shared/SiteLink";

type ExploreLink = { href: string; title: string; text: string; cta: string };

/** Two plain signposts to the Team and Achievements pages. */
export function AboutExplore({ heading, links }: { heading: string; links: ExploreLink[] }) {
  return (
    <section
      aria-labelledby="about-explore"
      className="mx-auto mt-24 max-w-6xl px-4 sm:px-6 lg:mt-32 lg:px-8"
    >
      <h2
        id="about-explore"
        className="font-serif text-4xl font-semibold tracking-tight text-foreground sm:text-5xl"
      >
        {heading}
      </h2>
      <div className="mt-10 grid border-t border-foreground/20 md:grid-cols-2 md:divide-x md:divide-foreground/15 rtl:md:divide-x-reverse">
        {links.map((link) => (
          <div
            key={link.href}
            className="flex flex-col items-start border-b border-foreground/15 py-8 md:border-b-0 md:px-8 md:first:ps-0 md:last:pe-0"
          >
            <h3 className="font-serif text-3xl font-semibold text-foreground">{link.title}</h3>
            <p className="mt-3 max-w-[40ch] text-pretty text-muted-foreground">{link.text}</p>
            <SiteLink
              href={link.href}
              className="mt-6 inline-flex h-11 items-center justify-center border border-primary px-6 text-sm font-semibold text-primary transition-colors keep-light hover:bg-primary hover:text-primary-foreground dark:bg-beige-50 dark:hover:bg-primary"
            >
              {link.cta}
            </SiteLink>
          </div>
        ))}
      </div>
    </section>
  );
}
