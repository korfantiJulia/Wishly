import { CalendarDays, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { staggerStyle } from "@/lib/motion";
import { ItemCard } from "@/components/ItemCard";
import { PageHeader } from "@/components/PageHeader";
import { SharePanel } from "@/components/SharePanel";
import { DeleteButton } from "@/components/forms/DeleteButton";
import { linkButtonClass } from "@/components/ui/form";
import { deleteItem } from "@/lib/actions/items";
import { deleteWishlist } from "@/lib/actions/wishlists";
import { getBaseUrl } from "@/lib/base-url";
import { requireUserId } from "@/lib/current-user";
import { getOwnedWishlist } from "@/lib/data/wishlists";
import { formatDate } from "@/lib/format";

export default async function WishlistPage({
  params,
}: PageProps<"/lists/[id]">) {
  const { id } = await params;
  const userId = await requireUserId();
  const list = await getOwnedWishlist(id, userId);
  if (!list) notFound();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={list.title} backHref="/lists" backLabel="My lists">
        {list.description && (
          <p className="text-sand-600">{list.description}</p>
        )}
        {list.eventDate && (
          <p className="flex items-center gap-1.5 text-sm text-sand-500">
            <CalendarDays aria-hidden className="size-4" />
            {formatDate(list.eventDate)}
          </p>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            href={`/lists/${list.id}/items/new`}
            className={linkButtonClass.primary}
          >
            <Plus aria-hidden className="size-4" />
            Add gift
          </Link>
          <Link
            href={`/lists/${list.id}/edit`}
            className={linkButtonClass.secondary}
          >
            <Pencil aria-hidden className="size-4" />
            Edit list
          </Link>
          <DeleteButton
            action={deleteWishlist.bind(null, list.id)}
            label="Delete list"
            confirmText={`Delete "${list.title}" and all its gifts?`}
          />
        </div>
      </PageHeader>

      <SharePanel
        url={`${getBaseUrl()}/s/${list.shareId}`}
        path={`/s/${list.shareId}`}
      />

      <h2 className="sr-only">Gifts</h2>
      {list.items.length === 0 ? (
        <div className="rounded-[28px] border-2 border-dashed border-sand-300 bg-white px-6 py-12 text-center text-sand-600">
          No gifts yet. Add the first one!
        </div>
      ) : (
        <ul className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.items.map((item, index) => (
            <li
              key={item.id}
              className="animate-rise"
              style={staggerStyle(index)}
            >
              <ItemCard
                item={item}
                actions={
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/lists/${list.id}/items/${item.id}/edit`}
                      className={linkButtonClass.secondary}
                    >
                      Edit
                    </Link>
                    <DeleteButton
                      action={deleteItem.bind(null, item.id)}
                      confirmText={`Delete "${item.title}"?`}
                    />
                  </div>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
