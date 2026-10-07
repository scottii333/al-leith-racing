"use client";

import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { toast } from "sonner";

import { Link } from "@/i18n/navigation";
import { LIVE_ROUTES } from "@/lib/live-routes";

/**
 * Internal link that only navigates when the page is built (see
 * `LIVE_ROUTES`). Otherwise it keeps its real `href` — so crawlers still see
 * it — but a click shows the "coming soon" message and stays put.
 */
export function SiteLink({
  href,
  onClick,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const t = useTranslations("common");
  // "/team#cintra" and "/contact?topic=media" count as live when the page is.
  const isLive = LIVE_ROUTES.includes(href.split(/[?#]/)[0]);

  return (
    <Link
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (isLive || event.defaultPrevented) return;
        event.preventDefault();
        toast(t("comingSoon"));
      }}
    />
  );
}
