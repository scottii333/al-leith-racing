"use client";

import { Link, usePathname } from "@/i18n/navigation";

export function NavLinks({
  links,
  className,
}: {
  links: { href: string; label: string }[];
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <ul className={className}>
      {links.map((link) => {
        const isActive = pathname === link.href;
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={isActive ? "page" : undefined}
              className={
                isActive
                  ? "text-sm font-medium text-primary"
                  : "text-sm font-medium text-foreground/80 transition-colors hover:text-primary"
              }
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
