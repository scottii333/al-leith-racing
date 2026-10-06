import { Reveal } from "@/components/shared/Reveal";
import { SiteLink } from "@/components/shared/SiteLink";

/** "Talk to the stable": the closing block every inner page ends with. */
export function ContactCta({
  heading,
  text,
  cta,
}: {
  heading: string;
  text: string;
  cta: string;
}) {
  return (
    <section
      aria-labelledby="contact-cta"
      className="mx-auto mt-24 max-w-6xl px-4 sm:px-6 lg:mt-32 lg:px-8"
    >
      <Reveal className="flex flex-col items-start justify-between gap-6 border-t border-foreground/20 pt-10 sm:flex-row sm:items-end">
        <div>
          <h2
            id="contact-cta"
            className="font-serif text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
          >
            {heading}
          </h2>
          <p className="mt-3 max-w-[50ch] text-pretty text-muted-foreground">
            {text}
          </p>
        </div>
        <SiteLink
          href="/contact"
          className="keep-light inline-flex h-12 shrink-0 items-center justify-center bg-primary px-7 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 dark:bg-beige-50 dark:text-navy-900 dark:hover:bg-beige-200"
        >
          {cta}
        </SiteLink>
      </Reveal>
    </section>
  );
}
