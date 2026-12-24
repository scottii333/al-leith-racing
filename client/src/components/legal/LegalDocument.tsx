import { Reveal } from "@/components/shared/Reveal";
import { SiteLink } from "@/components/shared/SiteLink";

import { LegalContents } from "./LegalContents";

export type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
  items?: string[];
  /** A page of this site where the reader can do what the section describes. */
  link?: { href: string; label: string };
};

export type LegalTable = {
  heading: string;
  columns: { name: string; type: string; purpose: string; duration: string };
  rows: { name: string; type: string; purpose: string; duration: string }[];
};

/**
 * A legal page (Terms, Privacy, Cookies): the title, the date it was last
 * changed, a short introduction, a list of its sections that follows the
 * reader, and the numbered sections themselves. Every legal page uses it, so they read
 * and behave the same way.
 */
export function LegalDocument({
  heading,
  updated,
  intro,
  contents,
  sections,
  table,
  tableAfter,
}: {
  heading: string;
  updated: string;
  intro: string;
  /** The title of the list of sections ("On this page"). */
  contents: string;
  sections: LegalSection[];
  table?: LegalTable;
  /** The id of the section after which the table is shown. */
  tableAfter?: string;
}) {
  return (
    <>
      <header className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h1 className="font-serif text-4xl leading-[0.98] min-[360px]:text-5xl font-semibold tracking-tight text-balance text-foreground sm:text-6xl lg:text-7xl">
          {heading}
        </h1>
        <p className="mt-6 font-mono text-xs tracking-[0.15em] text-accent uppercase">
          {updated}
        </p>
        <p className="mt-6 max-w-[62ch] text-lg text-pretty text-foreground/80">
          {intro}
        </p>
      </header>

      <div className="mx-auto mt-14 grid max-w-6xl gap-10 px-4 sm:px-6 lg:mt-20 lg:grid-cols-[16rem_1fr] lg:gap-16 lg:px-8">
        <LegalContents
          title={contents}
          items={sections.map(({ id, title }) => ({ id, title }))}
        />

        {/* min-w-0 lets this column shrink to the screen, so nothing inside can widen the page. */}
        <div className="max-w-3xl min-w-0">
          {sections.map((section, i) => (
            <Reveal key={section.id}>
              <section
                id={section.id}
                aria-labelledby={`${section.id}-title`}
                className="scroll-mt-28 border-t border-foreground/15 py-8 first:border-t-0 first:pt-0"
              >
                <h2
                  id={`${section.id}-title`}
                  className="flex items-baseline gap-4 font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
                >
                  <span
                    aria-hidden="true"
                    className="font-mono text-sm font-normal text-accent tabular-nums"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {section.title}
                </h2>
                <div className="mt-4 space-y-4 text-base text-pretty text-foreground/80">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {section.items && (
                    <ul className="list-disc space-y-2 ps-6 marker:text-accent">
                      {section.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                  {section.link && (
                    <SiteLink
                      href={section.link.href}
                      className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-accent"
                    >
                      {section.link.label}
                    </SiteLink>
                  )}
                </div>

                {table && tableAfter === section.id && (
                  <div className="mt-6">
                    <h3 className="font-serif text-lg font-semibold text-foreground">
                      {table.heading}
                    </h3>
                    {/* On a phone each cookie is a stacked block (name and type, then what it is for and how long it lasts); from tablet up, a table. */}
                    <div className="mt-3 border border-foreground/15 sm:overflow-x-auto">
                      <table className="w-full text-start text-sm max-sm:block sm:min-w-xl">
                        <thead className="bg-foreground/5 text-start font-mono text-[11px] tracking-[0.12em] uppercase max-sm:sr-only">
                          <tr>
                            {(
                              ["name", "type", "purpose", "duration"] as const
                            ).map((key) => (
                              <th
                                key={key}
                                scope="col"
                                className="px-3 py-2.5 text-start font-semibold"
                              >
                                {table.columns[key]}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-foreground/10 max-sm:block">
                          {table.rows.map((row) => (
                            <tr
                              key={row.name}
                              className="align-top max-sm:grid max-sm:grid-cols-[auto_1fr] max-sm:gap-x-3 max-sm:gap-y-2 max-sm:px-3 max-sm:py-4"
                            >
                              <th
                                scope="row"
                                dir="ltr"
                                className="px-3 py-3 text-start font-mono text-xs font-semibold text-foreground max-sm:p-0"
                              >
                                {row.name}
                              </th>
                              <td className="px-3 py-3 text-foreground/80 max-sm:p-0 max-sm:text-end">
                                {row.type}
                              </td>
                              <td
                                data-label={table.columns.purpose}
                                className="px-3 py-3 text-foreground/80 max-sm:col-span-2 max-sm:p-0 max-sm:before:mb-0.5 max-sm:before:block max-sm:before:font-mono max-sm:before:text-[10px] max-sm:before:tracking-[0.12em] max-sm:before:text-muted-foreground max-sm:before:uppercase max-sm:before:content-[attr(data-label)]"
                              >
                                {row.purpose}
                              </td>
                              <td
                                data-label={table.columns.duration}
                                className="px-3 py-3 text-foreground/80 max-sm:col-span-2 max-sm:p-0 max-sm:before:mb-0.5 max-sm:before:block max-sm:before:font-mono max-sm:before:text-[10px] max-sm:before:tracking-[0.12em] max-sm:before:text-muted-foreground max-sm:before:uppercase max-sm:before:content-[attr(data-label)]"
                              >
                                {row.duration}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            </Reveal>
          ))}
        </div>
      </div>
    </>
  );
}
