import { Gift, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CardGridSkeleton } from "@/components/Skeletons";
import { WishlistCard } from "@/components/WishlistCard";
import { IconTile } from "@/components/ui/IconTile";
import { linkButtonClass } from "@/components/ui/form";
import { requireUserId } from "@/lib/current-user";
import { getWishlistsByOwner } from "@/lib/data/wishlists";
import { staggerStyle } from "@/lib/motion";

export const metadata: Metadata = { title: "My lists" };

export default function MyListsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold tracking-[-0.03em]">My lists</h1>
        <Link href="/lists/new" className={linkButtonClass.primary}>
          <Plus aria-hidden className="size-4" />
          New list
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
      <div className="flex flex-col items-center gap-3 rounded-[28px] border-2 border-dashed border-sand-300 bg-white px-6 py-14 text-center">
        <IconTile icon={Gift} size="lg" />
        <h2 className="text-lg font-semibold">No lists yet</h2>
        <p className="max-w-sm text-sand-600">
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
    <ul className="grid auto-rows-fr gap-5 sm:grid-cols-2">
      {lists.map((list, index) => (
        <li key={list.id} className="animate-rise" style={staggerStyle(index)}>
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
