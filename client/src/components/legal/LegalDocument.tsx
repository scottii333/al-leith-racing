import { Reveal } from "@/components/shared/Reveal";

export type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
  items?: string[];
};

export type LegalTable = {
  heading: string;
  columns: { name: string; type: string; purpose: string; duration: string };
  rows: { name: string; type: string; purpose: string; duration: string }[];
};

/**
 * A legal page (Terms, Privacy, Cookies): the title, the date it was last
 * changed, a short introduction, a list of its sections to jump between, and
 * the numbered sections themselves. Every legal page uses it, so they read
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
        <h1 className="font-serif text-5xl leading-[0.98] font-semibold tracking-tight text-balance text-foreground sm:text-6xl lg:text-7xl">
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
        <nav
          aria-label={contents}
          className="lg:sticky lg:top-28 lg:self-start"
        >
          <p className="font-mono text-[11px] tracking-[0.15em] text-accent uppercase">
            {contents}
          </p>
          <ol className="mt-3 flex flex-col divide-y divide-foreground/10 border-y border-foreground/10 text-sm">
            {sections.map((section, i) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="flex gap-3 py-2.5 text-foreground/80 transition-colors hover:text-accent focus-visible:text-accent"
                >
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs text-muted-foreground tabular-nums"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="max-w-3xl">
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
                </div>

                {table && tableAfter === section.id && (
                  <div className="mt-6">
                    <h3 className="font-serif text-lg font-semibold text-foreground">
                      {table.heading}
                    </h3>
                    <div className="mt-3 overflow-x-auto border border-foreground/15">
                      <table className="w-full min-w-xl text-start text-sm">
                        <thead className="bg-foreground/5 text-start font-mono text-[11px] tracking-[0.12em] uppercase">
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
                        <tbody className="divide-y divide-foreground/10">
                          {table.rows.map((row) => (
                            <tr key={row.name} className="align-top">
                              <th
                                scope="row"
                                dir="ltr"
                                className="px-3 py-3 text-start font-mono text-xs font-semibold text-foreground"
                              >
                                {row.name}
                              </th>
                              <td className="px-3 py-3 text-foreground/80">
                                {row.type}
                              </td>
                              <td className="px-3 py-3 text-foreground/80">
                                {row.purpose}
                              </td>
                              <td className="px-3 py-3 text-foreground/80">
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
