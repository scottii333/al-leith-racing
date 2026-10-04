"use client";

import { useTransition } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/routing";

const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
};

export function LanguageSwitcher({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();

  return (
    <Select
      value={locale}
      onValueChange={(nextLocale) => {
        if (!nextLocale) return;
        startTransition(() => {
          router.replace(pathname, { locale: nextLocale as Locale });
        });
      }}
    >
      <SelectTrigger aria-label={label} size="sm" className="font-medium">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {locales.map((value) => (
          <SelectItem key={value} value={value}>
            {LOCALE_NAMES[value]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
