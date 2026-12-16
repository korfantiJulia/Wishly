import { EyeOff, ListPlus, Share2, Shuffle } from "lucide-react";
import Link from "next/link";
import { IconTile } from "@/components/ui/IconTile";
import { linkButtonClass } from "@/components/ui/form";

const steps = [
  {
    icon: ListPlus,
    title: "Make a list",
    text: "Create a wishlist for any occasion and add gifts by pasting a link from any shop.",
  },
  {
    icon: Share2,
    title: "Share the link",
    text: "Send one link to friends and family. They don't need an account.",
  },
  {
    icon: EyeOff,
    title: "Keep the surprise",
    text: "Friends secretly reserve gifts. They see what's taken, you don't.",
  },
];

export default function HomePage() {
  return (
    <div className="flex flex-col gap-16 py-8">
      <section className="flex flex-col items-center gap-6 text-center">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          Wishlists with <span className="text-rose-600">secret</span> gift
          reservations
        </h1>
        <p className="max-w-xl text-lg text-pretty text-stone-600">
          No more duplicate presents and no spoiled surprises.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/lists/new" className={linkButtonClass.primary}>
            Create a wishlist
          </Link>
          <Link href="/lists" className={linkButtonClass.secondary}>
            My lists
          </Link>
        </div>
      </section>

      <section aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="sr-only">
          How it works
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map((step) => (
            <li
              key={step.title}
              className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-6"
            >
              <IconTile icon={step.icon} />
              <h3 className="font-semibold">{step.title}</h3>
              <p className="text-sm text-stone-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col items-start gap-4 rounded-2xl border border-stone-200 bg-white p-6 sm:flex-row sm:items-center">
        <IconTile icon={Shuffle} />
        <div className="flex flex-1 flex-col gap-1">
          <h2 className="font-semibold">Planning a gift exchange?</h2>
          <p className="text-sm text-stone-600">
            Run a Secret Santa: invite people with a link, set a budget and draw
            names. Everyone gets their recipient&apos;s wishlist.
          </p>
        </div>
        <Link href="/santa/new" className={linkButtonClass.secondary}>
          Start Secret Santa
        </Link>
      </section>
    </div>
  );
}
