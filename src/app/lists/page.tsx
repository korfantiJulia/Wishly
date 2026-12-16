import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CardGridSkeleton } from "@/components/Skeletons";
import { WishlistCard } from "@/components/WishlistCard";
import { linkButtonClass } from "@/components/ui/form";
import { requireUserId } from "@/lib/current-user";
import { getWishlistsByOwner } from "@/lib/data/wishlists";

export const metadata: Metadata = { title: "My lists" };

export default function MyListsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">My lists</h1>
        <Link href="/lists/new" className={linkButtonClass.primary}>
          + New list
        </Link>
      </div>
      <Suspense fallback={<CardGridSkeleton count={2} />}>
        <MyLists />
      </Suspense>
    </div>
  );
}

async function MyLists() {
  const userId = await requireUserId();
  const lists = await getWishlistsByOwner(userId);

  if (lists.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
        <p className="text-4xl" aria-hidden>
          🎁
        </p>
        <h2 className="text-lg font-semibold">No lists yet</h2>
        <p className="max-w-sm text-stone-600">
          Create your first wishlist — for a birthday, a wedding or just
          because.
        </p>
        <Link href="/lists/new" className={linkButtonClass.primary}>
          Create a list
        </Link>
      </div>
    );
  }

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
