import Link from "next/link";
import { linkButtonClass } from "@/components/ui/form";

const steps = [
  {
    emoji: "📝",
    title: "Make a list",
    text: "Create a wishlist for any occasion and add gifts by pasting a link from any shop.",
  },
  {
    emoji: "🔗",
    title: "Share the link",
    text: "Send one link to friends and family. They don't need an account.",
  },
  {
    emoji: "🤫",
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
              className="flex flex-col gap-2 rounded-2xl border border-stone-200 bg-white p-6"
            >
              <span className="text-3xl" aria-hidden>
                {step.emoji}
              </span>
              <h3 className="font-semibold">{step.title}</h3>
              <p className="text-sm text-stone-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
