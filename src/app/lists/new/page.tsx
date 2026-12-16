import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { WishlistForm } from "@/components/forms/WishlistForm";

export const metadata: Metadata = { title: "New list" };

export default function NewListPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <PageHeader title="New wishlist" backHref="/lists" backLabel="My lists" />
      <WishlistForm mode="create" />
    </div>
  );
}
