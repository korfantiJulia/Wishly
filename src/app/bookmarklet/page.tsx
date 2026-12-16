import { Bookmark, MousePointerClick, MoveDown } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { BookmarkletButton } from "@/components/import/BookmarkletButton";

export const metadata: Metadata = { title: "Add from any shop" };

const steps = [
  {
    icon: Bookmark,
    title: "Show the bookmarks bar",
    text: "Press Ctrl+Shift+B (⌘+Shift+B on a Mac).",
  },
  {
    icon: MoveDown,
    title: "Drag the button there",
    text: "Drag the green button below onto the bookmarks bar.",
  },
  {
    icon: MousePointerClick,
    title: "Press it on any product page",
    text: "Wishly opens with the name, photo and price filled in.",
  },
];

export default function BookmarkletPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <PageHeader title="Add gifts from any shop">
        <p className="text-lg text-pretty text-sand-600">
          Some shops, like Amazon and Sephora, block our server, so pasting a
          link can&apos;t read the price and photo. This button reads them right
          in your browser, from the page you&apos;re looking at.
        </p>
      </PageHeader>

      <ol className="grid gap-4 sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, index) => (
          <li
            key={title}
            className="flex flex-col gap-2 rounded-[28px] border border-transparent bg-white p-5 shadow-card"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-coral-700">
              <Icon aria-hidden className="size-4" />
              Step {index + 1}
            </span>
            <h2 className="font-bold tracking-tight">{title}</h2>
            <p className="text-sm text-sand-600">{text}</p>
          </li>
        ))}
      </ol>

      <div className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-brand-200 bg-brand-50 px-6 py-10 text-center">
        <BookmarkletButton />
        <p className="text-sm text-sand-600">Drag me to your bookmarks bar</p>
      </div>

      <p className="text-sm text-sand-600">
        It only reads the product name, photo and price from the page and opens
        Wishly with them. Nothing is sent anywhere else, and it doesn&apos;t run
        until you press it. On a phone, paste the product link into the gift
        form instead.
      </p>
    </div>
  );
}
