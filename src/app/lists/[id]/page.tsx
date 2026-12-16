import { notFound } from "next/navigation";
import { ItemCard } from "@/components/ItemCard";
import { getWishlist } from "@/lib/data/wishlists";
import { formatDate } from "@/lib/format";

export default async function WishlistPage({
  params,
}: PageProps<"/lists/[id]">) {
  const { id } = await params;
  const list = await getWishlist(id);
  if (!list) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{list.title}</h1>
        {list.description && (
          <p className="mt-2 text-stone-600">{list.description}</p>
        )}
        {list.eventDate && (
          <p className="mt-1 text-sm text-stone-500">
            📅 {formatDate(list.eventDate)}
          </p>
        )}
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.items.map((item) => (
          <li key={item.id}>
            <ItemCard item={item} />
          </li>
        ))}
      </ul>
    </div>
  );
}
