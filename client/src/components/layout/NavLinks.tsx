"use client";

import { usePathname } from "@/i18n/navigation";
import { SiteLink } from "@/components/shared/SiteLink";
import { cn } from "@/lib/utils";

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
            <SiteLink
              href={link.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "inline-block text-sm font-medium whitespace-nowrap transition-[color,transform] duration-300 ease-out",
                isActive
                  ? "text-primary"
                  : "text-foreground/80 hover:text-navy-800 motion-safe:hover:scale-105 dark:hover:text-navy-200",
              )}
            >
              {link.label}
            </SiteLink>
          </li>
        );
      })}
    </ul>
  );
}
