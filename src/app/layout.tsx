import type { Metadata } from "next";
import Link from "next/link";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { getBaseUrl } from "@/lib/base-url";
import "./globals.css";

// Display and body font. It has no Cyrillic, so Geist covers those glyphs.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  // Makes relative OG image URLs absolute, as messengers require.
  metadataBase: new URL(getBaseUrl()),
  title: {
    default: "Wishly — wishlists with secret gift reservations",
    template: "%s · Wishly",
  },
  description:
    "Create wishlists for any occasion, share a link with friends and let them secretly reserve gifts.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${geistSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-sand-50 text-sand-900">
        {/* Lets keyboard users jump over the header. */}
        <a
          href="#content"
          className="sr-only rounded-full bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main
          id="content"
          className="mx-auto w-full max-w-5xl flex-1 px-4 py-8"
        >
          {children}
        </main>
        <footer className="border-t border-sand-200 py-6 text-center text-sm text-sand-500">
          <p>Wishly · a portfolio project built with Next.js</p>
          <nav aria-label="Footer" className="mt-2 flex justify-center gap-4">
            <Link href="/privacy" className="hover:text-sand-800">
              Privacy
            </Link>
            <a
              href="https://github.com/korfantiJulia/Wishly"
              className="hover:text-sand-800"
              rel="noopener noreferrer"
              target="_blank"
            >
              Source on GitHub
            </a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
