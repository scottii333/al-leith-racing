"use client";

import { MenuIcon } from "lucide-react";
import { useState } from "react";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Link, usePathname } from "@/i18n/navigation";

export function MobileNav({
  links,
  labels,
}: {
  links: { href: string; label: string }[];
  labels: { menu: string; closeMenu: string };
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
            <ul className="flex flex-col divide-y divide-border">
              {links.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={
                        isActive
                          ? "block py-3 text-sm font-medium text-primary"
                          : "block py-3 text-sm font-medium text-foreground/80 transition-colors hover:text-primary"
                      }
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}
