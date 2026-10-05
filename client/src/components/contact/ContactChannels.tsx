import { ArrowUpRightIcon } from "lucide-react";

import {
  WhatsAppDialog,
  WhatsAppGlyph,
} from "@/components/layout/WhatsAppButton";
import {
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  WHATSAPP_DISPLAY,
} from "@/lib/contact";
import { cn } from "@/lib/utils";

function InstagramGlyph(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

const CHANNEL =
  "group flex w-full cursor-pointer items-center gap-4 border border-accent/40 bg-beige-100/50 p-4 text-start transition-colors duration-500 hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent keep-light dark:bg-beige-100";

/** The WhatsApp and Instagram cards, shared by the homepage and the Contact page. */
export function ContactChannels({
  whatsapp,
  instagram,
  openInNewTab,
  className,
}: {
  whatsapp: { label: string; hint: string };
  instagram: { label: string; hint: string };
  openInNewTab: string;
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-col gap-4", className)}>
      <li>
        <WhatsAppDialog triggerProps={{ className: CHANNEL }}>
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white">
            <WhatsAppGlyph className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-serif text-xl font-semibold text-foreground">
              {whatsapp.label}
            </span>
            <span
              dir="ltr"
              className="block font-mono text-sm text-muted-foreground rtl:text-end"
            >
              {WHATSAPP_DISPLAY}
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              {whatsapp.hint}
            </span>
          </span>
          <ArrowUpRightIcon
            className="size-5 shrink-0 text-accent transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100"
            aria-hidden="true"
          />
        </WhatsAppDialog>
      </li>
      <li>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={CHANNEL}
        >
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-linear-to-tr from-[#fd5949] to-[#d6249f] text-white"
          >
            <InstagramGlyph className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-serif text-xl font-semibold text-foreground">
              {instagram.label}
            </span>
            <span
              dir="ltr"
              className="block font-mono text-sm text-muted-foreground rtl:text-end"
            >
              {INSTAGRAM_HANDLE}
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              {instagram.hint}
            </span>
          </span>
          <ArrowUpRightIcon
            className="size-5 shrink-0 text-accent transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100"
            aria-hidden="true"
          />
          <span className="sr-only">{openInNewTab}</span>
        </a>
      </li>
    </ul>
  );
}
