import { EyeOff, ListPlus, Share2, Shuffle, Sparkles } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { DemoButton } from "@/components/DemoButton";
import { IconTile } from "@/components/ui/IconTile";
import { linkButtonClass } from "@/components/ui/form";
import { isDemoLoginEnabled } from "@/lib/demo/rules";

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
      {/* Hero choreography, seen once per visit: the title leads, the text
          and buttons follow it with a smaller rise; the eyebrow only fades. */}
      <section className="flex flex-col items-center gap-6 pt-6 text-center">
        <span
          className="inline-flex animate-rise items-center gap-2 rounded-full bg-coral-50 px-3 py-1.5 text-sm font-semibold text-coral-700"
          style={{ "--rise": "0px", "--duration": "400ms" } as CSSProperties}
        >
          <Sparkles aria-hidden className="size-4" />
          No more duplicate presents
        </span>
        <h1
          className="max-w-3xl animate-rise text-5xl leading-[1.02] font-extrabold tracking-[-0.04em] text-balance sm:text-7xl"
          style={{ "--rise": "12px", "--duration": "600ms" } as CSSProperties}
        >
          Wishlists with{" "}
          <span className="rounded-[0.25em] bg-coral-500 [box-decoration-break:clone] px-[0.18em] text-sand-50">
            secret
          </span>{" "}
          gift reservations
        </h1>
        <p
          className="max-w-xl animate-rise text-lg text-pretty text-sand-600"
          style={
            {
              "--rise": "8px",
              "--duration": "500ms",
              "--delay": "80ms",
            } as CSSProperties
          }
        >
          Share one link. Friends quietly claim gifts: they see what&apos;s
          taken, you never do.
        </p>
        <div
          className="flex animate-rise flex-wrap justify-center gap-3"
          style={
            {
              "--rise": "6px",
              "--duration": "500ms",
              "--delay": "140ms",
            } as CSSProperties
          }
        >
          <Link href="/lists/new" className={linkButtonClass.primary}>
            Create a wishlist
          </Link>
          {isDemoLoginEnabled ? (
            <DemoButton variant="secondary" />
          ) : (
            <Link href="/lists" className={linkButtonClass.secondary}>
              My lists
            </Link>
          )}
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
              className="flex flex-col gap-3 rounded-[28px] border border-transparent bg-white p-6 shadow-card"
            >
              <IconTile icon={step.icon} />
              <h3 className="text-lg font-bold tracking-tight">{step.title}</h3>
              <p className="text-sm text-sand-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col items-start gap-4 rounded-[28px] border border-transparent bg-white p-6 shadow-card sm:flex-row sm:items-center">
        <IconTile icon={Shuffle} />
        <div className="flex flex-1 flex-col gap-1">
          <h2 className="text-lg font-bold tracking-tight">
            Planning a gift exchange?
          </h2>
          <p className="text-sm text-sand-600">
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
