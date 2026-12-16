import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { WishlistForm } from "@/components/forms/WishlistForm";
import { requireUserId } from "@/lib/current-user";
import { getOwnedWishlist } from "@/lib/data/wishlists";
import { toWishlistFormValues } from "@/lib/form-values";

export const metadata: Metadata = { title: "Edit list" };

export default async function EditListPage({
  params,
}: PageProps<"/lists/[id]/edit">) {
  const { id } = await params;
  const userId = await requireUserId();
  const list = await getOwnedWishlist(id, userId);
  if (!list) notFound();

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <PageHeader
        title="Edit list"
        backHref={`/lists/${list.id}`}
        backLabel={list.title}
      />
      <WishlistForm
        mode="edit"
        listId={list.id}
        defaultValues={toWishlistFormValues(list)}
      />
    </div>
  );
}
