import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { SantaGameForm } from "@/components/santa/SantaGameForm";

export const metadata: Metadata = { title: "New Secret Santa game" };

export default function NewSantaGamePage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <PageHeader
        title="New Secret Santa game"
        backHref="/santa"
        backLabel="Secret Santa"
      >
        <p className="text-stone-600">
          You&apos;ll get an invite link to share. When everyone has joined, you
          draw the names.
        </p>
      </PageHeader>
      <SantaGameForm />
    </div>
  );
}
