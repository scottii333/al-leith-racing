import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteName = "Al Leith Racing";
const siteDescription =
  "Al Leith Racing — thoroughbred racing stables, results, and news.";

export const metadata: Metadata = {
  title: {
    default: `${siteName} | Thoroughbred Racing Stables`,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  applicationName: siteName,
  openGraph: {
    type: "website",
    siteName,
    title: `${siteName} | Thoroughbred Racing Stables`,
    description: siteDescription,
  },
  twitter: {
    card: "summary",
    title: `${siteName} | Thoroughbred Racing Stables`,
    description: siteDescription,
  },
};

export const viewport: Viewport = {
  themeColor: "#f0e6d2",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
