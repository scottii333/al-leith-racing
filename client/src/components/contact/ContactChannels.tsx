import { ArrowUpRightIcon } from "lucide-react";

import {
  WhatsAppDialog,
  WhatsAppGlyph,
} from "@/components/layout/WhatsAppButton";
import { SocialIcon } from "@/components/shared/SocialIcons";
import { SOCIAL_LINKS, WHATSAPP_DISPLAY } from "@/lib/contact";
import { cn } from "@/lib/utils";

const CHANNEL =
  "group flex w-full cursor-pointer items-center gap-4 border border-accent/40 bg-beige-100/50 p-4 text-start transition-colors duration-500 hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent keep-light dark:bg-beige-100";

/**
 * WhatsApp, then the stable's three social profiles (Instagram, TikTok and
 * Facebook), shared by the homepage and the Contact page.
 */
export function ContactChannels({
  whatsapp,
  socials,
  followHint,
  openInNewTab,
  className,
}: {
  whatsapp: { label: string; hint: string };
  /** The name of each profile, by key. */
  socials: Record<(typeof SOCIAL_LINKS)[number]["key"], string>;
  /** One line under the three profiles. */
  followHint: string;
  openInNewTab: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <ul>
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
      </ul>

      <div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {SOCIAL_LINKS.map((social) => (
            <li key={social.key}>
              <a
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative flex h-full cursor-pointer items-center gap-4 border border-accent/40 bg-beige-100/50 p-4 text-start transition-colors duration-500 hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent keep-light sm:flex-col sm:items-start sm:gap-3 dark:bg-beige-100"
              >
                <SocialIcon name={social.key} className="size-10 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-lg font-semibold text-foreground">
                    {socials[social.key]}
                  </span>
                  {social.handle && (
                    <span
                      dir="ltr"
                      className="block font-mono text-xs text-muted-foreground rtl:text-end"
                    >
                      {/* May break after a dot, never in the middle of a word. */}
                      {social.handle.replaceAll(".", ".\u200b")}
                    </span>
                  )}
                </span>
                <ArrowUpRightIcon
                  className="absolute end-3 top-3 size-4 shrink-0 text-accent transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100"
                  aria-hidden="true"
                />
                <span className="sr-only">{openInNewTab}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">{followHint}</p>
      </div>
    </div>
  );
}
