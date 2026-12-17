import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/PageHeader";
import { DeleteButton } from "@/components/forms/DeleteButton";
import { deleteAccount } from "@/lib/actions/account";
import { requireUser } from "@/lib/current-user";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <PageHeader title="Account" />
      <Suspense
        fallback={
          <div className="h-48 animate-pulse rounded-[28px] bg-white shadow-card" />
        }
      >
        <AccountDetails />
      </Suspense>
    </div>
  );
}

async function AccountDetails() {
  const user = await requireUser();
  return (
    <>
      <section className="flex flex-col gap-1 rounded-[28px] border border-transparent bg-white p-6 shadow-card">
        <p className="text-lg font-bold tracking-tight">{user.name}</p>
        <p className="text-sand-600">{user.email}</p>
      </section>

      <section className="flex flex-col items-start gap-3 rounded-[28px] border border-red-200 bg-white p-6">
        <h2 className="text-lg font-bold tracking-tight">Delete account</h2>
        <p className="text-sm text-sand-600">
          This deletes your wishlists, gifts and the Secret Santa games you
          organize, right away. It can&apos;t be undone. See the{" "}
          <Link
            href="/privacy"
            className="font-medium text-brand-700 underline"
          >
            privacy policy
          </Link>{" "}
          for what we store.
        </p>
        <DeleteButton
          action={deleteAccount}
          label="Delete my account"
          confirmText="Delete your account and all your lists? This can't be undone."
        />
      </section>
    </>
  );
}
