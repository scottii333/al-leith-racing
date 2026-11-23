import type { Metadata, Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { routing, rtlLocales, type Locale } from "@/i18n/routing";
import { APP_URL } from "@/lib/app-site";
import "../../globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = { metadataBase: APP_URL };

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fdfbf6" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1830" },
  ],
};

/**
 * The app page's own frame, without the website's header, footer, WhatsApp
 * button or cookie banner: the page is one screen and sets no cookies. Light
 * or dark follows the device, like the app, until the visitor picks one.
 */
export default async function MembersAppLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      dir={rtlLocales.includes(locale as Locale) ? "rtl" : "ltr"}
      className={`${geistSans.variable} ${fraunces.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-background">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          storageKey="alr-app-theme"
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
