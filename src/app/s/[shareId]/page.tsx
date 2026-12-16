import { CalendarDays, Eye, EyeOff } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { staggerStyle } from "@/lib/motion";
import { ItemCard } from "@/components/ItemCard";
import { ReserveControl } from "@/components/ReserveControl";
import { getCurrentUser } from "@/lib/current-user";
import { getSharedList, getSharedListSummary } from "@/lib/data/shared-lists";
import { formatDate, pluralize } from "@/lib/format";
import { getGuestToken } from "@/lib/guest-token";

export async function generateMetadata({
  params,
}: PageProps<"/s/[shareId]">): Promise<Metadata> {
  const { shareId } = await params;
  const list = await getSharedListSummary(shareId);
  if (!list) return { title: "Wishlist not found" };

  const owner = list.owner.name ?? "A friend";
  const title = `${list.title} — ${owner}'s wishlist`;
  const description =
    list.description ??
    `${pluralize(list._count.items, "gift idea", "gift ideas")}. Reserve one secretly so nobody buys the same present.`;

  // The OG image comes from ./opengraph-image.tsx automatically.
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
    // Personal lists shouldn't show up in search results.
    robots: { index: false, follow: false },
  };
}

export default async function SharedListPage({
  params,
}: PageProps<"/s/[shareId]">) {
  const { shareId } = await params;
  const [viewer, guestToken] = await Promise.all([
    getCurrentUser(),
    getGuestToken(),
  ]);
  const shared = await getSharedList(shareId, {
    userId: viewer?.id,
    guestToken,
  });
  if (!shared) notFound();

  const { list } = shared;
  const ownerName = list.owner.name ?? "A friend";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-brand-700">
          {ownerName}&apos;s wishlist
        </p>
        <h1 className="text-4xl font-extrabold tracking-[-0.03em]">
          {list.title}
        </h1>
        {list.description && (
          <p className="text-sand-600">{list.description}</p>
        )}
        {list.eventDate && (
          <p className="flex items-center gap-1.5 text-sm text-sand-500">
            <CalendarDays aria-hidden className="size-4" />
            {formatDate(list.eventDate)}
          </p>
        )}
      </div>

      {shared.isOwner ? (
        <div className="flex flex-col gap-3 rounded-[28px] border border-amber-200 bg-amber-50 p-4 text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2">
            <Eye aria-hidden className="mt-0.5 size-5 shrink-0" />
            <span>
              This is how your friends see your list.{" "}
              <strong>Reservations are hidden from you</strong> to keep the
              surprise.
            </span>
          </p>
          <Link
            href={`/lists/${list.id}`}
            className="shrink-0 font-medium underline underline-offset-2"
          >
            Manage list
          </Link>
        </div>
      ) : (
        <p className="flex items-start gap-2 rounded-[28px] border border-transparent bg-white p-4 text-sand-700 shadow-card">
          <EyeOff
            aria-hidden
            className="mt-0.5 size-5 shrink-0 text-brand-700"
          />
          <span>
            Pick a gift and reserve it. Other guests will see it&apos;s taken —{" "}
            {ownerName} won&apos;t.
          </span>
        </p>
      )}

      <h2 className="sr-only">Gifts</h2>
      {shared.items.length === 0 ? (
        <div className="rounded-[28px] border-2 border-dashed border-sand-300 bg-white px-6 py-12 text-center text-sand-600">
          This list is empty for now.
        </div>
      ) : (
        <ul className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shared.isOwner
            ? shared.items.map((item, index) => (
                <li
                  key={item.id}
                  className="animate-rise"
                  style={staggerStyle(index)}
                >
                  <ItemCard item={item} />
                </li>
              ))
            : shared.items.map((item, index) => (
                <li
                  key={item.id}
                  className="animate-rise"
                  style={staggerStyle(index)}
                >
                  <ItemCard
                    item={item}
                    actions={
                      <ReserveControl
                        itemId={item.id}
                        itemTitle={item.title}
                        reservation={item.reservation}
                      />
                    }
                  />
                </li>
              ))}
        </ul>
      )}
    </div>
  );
}
