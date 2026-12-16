import { Suspense } from "react";
import { WishlistCard } from "@/components/WishlistCard";
import { CardGridSkeleton } from "@/components/Skeletons";
import { getWishlists } from "@/lib/data/wishlists";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">My wishlists</h1>
      {/* The heading is part of the static shell; DB data streams in. */}
      <Suspense fallback={<CardGridSkeleton count={2} />}>
        <WishlistGrid />
      </Suspense>
    </div>
  );
}

async function WishlistGrid() {
  const lists = await getWishlists();

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {lists.map((list) => (
        <li key={list.id}>
          <WishlistCard
            href={`/lists/${list.id}`}
            title={list.title}
            description={list.description}
            eventDate={list.eventDate}
            itemCount={list._count.items}
          />
        </li>
      ))}
    </ul>
  );
}
