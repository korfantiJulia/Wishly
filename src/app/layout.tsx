import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { getBaseUrl } from "@/lib/base-url";
import "./globals.css";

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
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-stone-50 text-stone-900">
        <SiteHeader />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
