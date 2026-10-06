import { Breadcrumb } from "@/components/shared/Breadcrumb";

/** Breadcrumb, the page's one h1 and a short factual lead. */
export function PageHeader({
  breadcrumb,
  heading,
  lead,
}: {
  breadcrumb: { label: string; home: string; current: string };
  heading: string;
  lead: string;
}) {
  return (
    <header className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <Breadcrumb {...breadcrumb} />
      <h1 className="mt-10 font-serif text-5xl leading-[0.98] font-semibold tracking-tight text-balance text-foreground sm:text-6xl lg:mt-14 lg:text-7xl">
        {heading}
      </h1>
      <p className="mt-8 max-w-[62ch] text-lg text-pretty text-foreground/80">{lead}</p>
    </header>
  );
}
