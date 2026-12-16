import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { ItemForm } from "@/components/forms/ItemForm";
import { requireUserId } from "@/lib/current-user";
import { getOwnedWishlist } from "@/lib/data/wishlists";

export const metadata: Metadata = { title: "Add gift" };

export default async function NewItemPage({
  params,
}: PageProps<"/lists/[id]/items/new">) {
  const { id } = await params;
  const userId = await requireUserId();
  const list = await getOwnedWishlist(id, userId);
  if (!list) notFound();

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <PageHeader
        title="Add a gift"
        backHref={`/lists/${list.id}`}
        backLabel={list.title}
      />
      <ItemForm mode="create" listId={list.id} />
    </div>
  );
}
