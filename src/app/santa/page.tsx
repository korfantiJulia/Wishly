import { Plus, Shuffle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CardGridSkeleton } from "@/components/Skeletons";
import { StatusBadge } from "@/components/santa/StatusBadge";
import { linkButtonClass } from "@/components/ui/form";
import { requireUserId } from "@/lib/current-user";
import { getMySantaGames } from "@/lib/data/santa";
import { formatDate, pluralize } from "@/lib/format";

export const metadata: Metadata = { title: "Secret Santa" };

export default function SantaGamesPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight">Secret Santa</h1>
          <p className="text-stone-600">
            Draw names with friends. Everyone sees only whom they give to.
          </p>
        </div>
        <Link href="/santa/new" className={linkButtonClass.primary}>
          <Plus aria-hidden className="size-4" />
          New game
        </Link>
      </div>
      <Suspense fallback={<CardGridSkeleton count={2} />}>
        <MyGames />
      </Suspense>
    </div>
  );
}

async function MyGames() {
  const userId = await requireUserId();
  const games = await getMySantaGames(userId);

  if (games.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
          <Shuffle aria-hidden className="size-6" />
        </span>
        <h2 className="text-lg font-semibold">No games yet</h2>
        <p className="max-w-sm text-stone-600">
          Start a game and send the invite link to your friends, family or
          colleagues.
        </p>
        <Link href="/santa/new" className={linkButtonClass.primary}>
          Start a game
        </Link>
      </div>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {games.map((game) => (
        <li key={game.id}>
          <Link
            href={`/santa/${game.id}`}
            className="flex h-full flex-col gap-2 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-rose-300 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold">{game.title}</h2>
              <StatusBadge drawn={game.status === "DRAWN"} />
            </div>
            <p className="text-sm text-stone-600">
              {pluralize(game.participantCount, "person", "people")}
              {game.exchangeDate && ` · ${formatDate(game.exchangeDate)}`}
              {game.isOrganizer && " · You organize"}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
