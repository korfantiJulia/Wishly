import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { ItemForm } from "@/components/forms/ItemForm";
import { requireUserId } from "@/lib/current-user";
import { getOwnedItem } from "@/lib/data/wishlists";
import { toItemFormValues } from "@/lib/form-values";

export const metadata: Metadata = { title: "Edit gift" };

export default async function EditItemPage({
  params,
}: PageProps<"/lists/[id]/items/[itemId]/edit">) {
  const { id, itemId } = await params;
  const userId = await requireUserId();
  const item = await getOwnedItem(itemId, userId);
  if (!item || item.wishlistId !== id) notFound();

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <PageHeader
        title="Edit gift"
        backHref={`/lists/${id}`}
        backLabel="Back to list"
      />
      <ItemForm
        mode="edit"
        itemId={item.id}
        defaultValues={toItemFormValues(item)}
      />
    </div>
  );
}
