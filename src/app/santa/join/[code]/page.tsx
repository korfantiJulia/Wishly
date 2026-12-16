import { Shuffle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SantaDetails } from "@/components/santa/SantaDetails";
import { ActionButton } from "@/components/ui/ActionButton";
import { linkButtonClass } from "@/components/ui/form";
import { joinSantaGame } from "@/lib/actions/santa";
import { requireUserId } from "@/lib/current-user";
import { getSantaInvite } from "@/lib/data/santa";

export const metadata: Metadata = {
  title: "Join Secret Santa",
  // Invite links are private: keep them out of search engines.
  robots: { index: false },
};

export default async function JoinSantaPage({
  params,
}: PageProps<"/santa/join/[code]">) {
  const { code } = await params;
  const userId = await requireUserId();
  const invite = await getSantaInvite(code, userId);
  if (!invite) notFound();
  if (invite.alreadyJoined) redirect(`/santa/${invite.id}`);

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-5 rounded-2xl border border-stone-200 bg-white px-6 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
        <Shuffle aria-hidden className="size-6" />
      </span>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-stone-500">
          You&apos;re invited to a Secret Santa
        </p>
        <h1 className="text-3xl font-bold tracking-tight">{invite.title}</h1>
      </div>
      <SantaDetails
        budget={invite.budget}
        currency={invite.currency}
        exchangeDate={invite.exchangeDate}
        organizerName={invite.organizerName}
        participantCount={invite.participantCount}
        className="justify-center"
      />
      {invite.status === "OPEN" ? (
        <ActionButton
          action={joinSantaGame.bind(null, code)}
          pendingLabel="Joining…"
        >
          Join the game
        </ActionButton>
      ) : (
        <>
          <p className="text-stone-700">
            The names have already been drawn, so this game is closed.
          </p>
          <Link href="/santa" className={linkButtonClass.secondary}>
            My Secret Santa games
          </Link>
        </>
      )}
    </div>
  );
}
