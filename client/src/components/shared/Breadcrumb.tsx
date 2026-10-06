import { SiteLink } from "@/components/shared/SiteLink";

/** "Home / This page" trail at the top of an inner page. */
export function Breadcrumb({
  label,
  home,
  current,
}: {
  label: string;
  home: string;
  current: string;
}) {
  return (
    <nav aria-label={label}>
      <ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <li>
          <SiteLink
            href="/"
            className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {home}
          </SiteLink>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current="page" className="text-foreground">
          {current}
        </li>
      </ol>
    </nav>
  );
}
