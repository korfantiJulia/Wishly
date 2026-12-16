import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/PageHeader";
import { AddFromPage } from "@/components/import/AddFromPage";
import { getCurrentUser } from "@/lib/current-user";
import { getWishlistsByOwner } from "@/lib/data/wishlists";

export const metadata: Metadata = {
  title: "Add a gift",
  robots: { index: false },
};

/**
 * Opened by the "Add to Wishly" bookmarklet with the product data in the URL
 * fragment. Not behind the auth proxy on purpose: the page first saves the
 * fragment, then asks to sign in, so the product isn't lost on the way.
 */
export default function AddPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <PageHeader title="Add a gift" backHref="/lists" backLabel="My lists" />
      <Suspense fallback={<FormSkeleton />}>
        <AddForUser />
      </Suspense>
    </div>
  );
}

async function AddForUser() {
  const user = await getCurrentUser();
  const lists = user?.id ? await getWishlistsByOwner(user.id) : [];
  return (
    <AddFromPage
      signedIn={!!user?.id}
      lists={lists.map(({ id, title }) => ({ id, title }))}
    />
  );
}

function FormSkeleton() {
  return (
    <div
      aria-hidden
      className="h-96 animate-pulse rounded-[28px] bg-white shadow-card"
    />
  );
}
