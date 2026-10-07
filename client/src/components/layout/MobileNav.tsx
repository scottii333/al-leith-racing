"use client";

import { MenuIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { usePathname } from "@/i18n/navigation";
import { SiteLink } from "@/components/shared/SiteLink";
import { cn } from "@/lib/utils";

export function MobileNav({
  links,
  labels,
  languageSwitcher,
  socials,
  tools,
}: {
  links: { href: string; label: string }[];
  labels: { menu: string; closeMenu: string };
  languageSwitcher?: ReactNode;
  /** The stable's social profiles, shown under the menu. */
  socials?: ReactNode;
  /** Search and the light/dark switch — in the menu only on the narrowest phones, where the header has no room for them. */
  tools?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          aria-label={labels.menu}
          className="inline-flex size-9 cursor-pointer items-center justify-center text-foreground/80 transition-colors hover:bg-primary/10 hover:text-primary"
        >
          <MenuIcon className="size-5" aria-hidden="true" />
        </SheetTrigger>
        <SheetContent side="right" closeLabel={labels.closeMenu}>
          <SheetHeader>
            <SheetTitle>{labels.menu}</SheetTitle>
          </SheetHeader>
          <nav aria-label={labels.menu}>
            <ul className="flex flex-col divide-y divide-accent/30">
              {links.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <li key={link.href}>
                    <SiteLink
                      href={link.href}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "block py-3 text-sm font-medium transition-[color,transform] duration-300 ease-out ltr:origin-left rtl:origin-right",
                        isActive
                          ? "text-primary"
                          : "text-foreground/80 hover:text-navy-800 motion-safe:hover:scale-[1.03]",
                      )}
                    >
                      {link.label}
                    </SiteLink>
                  </li>
                );
              })}
            </ul>
          </nav>
          {tools && (
            <div className="mt-4 border-t border-accent/30 pt-2 min-[360px]:hidden">
              {tools}
            </div>
          )}
          {socials && (
            <div className="mt-6 border-t border-accent/30 pt-4">{socials}</div>
          )}
          {languageSwitcher && (
            <div className="mt-auto border-t border-accent/30 pt-4">
              {languageSwitcher}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
