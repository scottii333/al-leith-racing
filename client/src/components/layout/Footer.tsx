import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";

export async function Footer() {
  const t = await getTranslations();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-navy-800 bg-navy-900 text-beige-100">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-12 text-center sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-sm outline-offset-4"
          aria-label={t("header.homeLabel")}
        >
          <span className="flex h-11 w-11 items-center justify-center bg-beige-50 p-1.5">
            <Image
              src="/leith-logo.png"
              alt="Al Leith Racing stables crest — horse head emblem in the Libyan flag colours"
              width={40}
              height={40}
              className="h-full w-full object-contain"
            />
          </span>
          <span className="font-serif text-lg font-semibold tracking-tight text-beige-50">
            Al Leith Racing
          </span>
        </Link>
        <p className="max-w-md text-sm text-navy-200">{t("footer.tagline")}</p>
        <p className="text-xs text-navy-300">
          © {year} Al Leith Racing. {t("footer.rights")}
        </p>
      </div>
    </footer>
  );
}
