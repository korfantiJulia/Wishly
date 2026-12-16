import { Ban, Gift, Shuffle, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { SharePanel } from "@/components/SharePanel";
import { DeleteButton } from "@/components/forms/DeleteButton";
import { ExclusionForm } from "@/components/santa/ExclusionForm";
import { SantaDetails } from "@/components/santa/SantaDetails";
import { StatusBadge } from "@/components/santa/StatusBadge";
import { WishlistPicker } from "@/components/santa/WishlistPicker";
import { ActionButton } from "@/components/ui/ActionButton";
import { linkButtonClass } from "@/components/ui/form";
import {
  deleteSantaGame,
  drawSantaGame,
  leaveSantaGame,
  removeSantaExclusion,
  removeSantaParticipant,
} from "@/lib/actions/santa";
import { getBaseUrl } from "@/lib/base-url";
import { requireUserId } from "@/lib/current-user";
import { type SantaGameView, getSantaGameForUser } from "@/lib/data/santa";
import { getWishlistsByOwner } from "@/lib/data/wishlists";
import { formatPrice } from "@/lib/format";
import { MIN_SANTA_PARTICIPANTS } from "@/lib/santa/rules";

export const metadata: Metadata = { title: "Secret Santa" };

export default async function SantaGamePage({
  params,
}: PageProps<"/santa/[id]">) {
  const { id } = await params;
  const userId = await requireUserId();
  const [game, lists] = await Promise.all([
    getSantaGameForUser(id, userId),
    getWishlistsByOwner(userId),
  ]);
  if (!game) notFound();

  const isOpen = game.status === "OPEN";

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={game.title} backHref="/santa" backLabel="Secret Santa">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge drawn={!isOpen} />
          <SantaDetails
            budget={game.budget}
            currency={game.currency}
            exchangeDate={game.exchangeDate}
            organizerName={game.organizerName}
            participantCount={game.participants.length}
          />
        </div>
      </PageHeader>

      {isOpen ? <WaitingCard game={game} /> : <AssignmentCard game={game} />}

      {isOpen && (
        <SharePanel
          url={`${getBaseUrl()}/santa/join/${game.inviteCode}`}
          heading="Invite people"
          label="Invite link"
        >
          <p className="text-sm text-stone-600">
            Anyone with this link can sign in and join until the names are
            drawn.
          </p>
        </SharePanel>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <WishlistPicker
          gameId={game.id}
          lists={lists.map(({ id, title }) => ({ id, title }))}
          selectedId={game.me.wishlistId}
        />
      </section>

      <Participants game={game} />

      {game.isOrganizer && isOpen && game.participants.length >= 2 && (
        <Exclusions game={game} />
      )}

      <div className="flex flex-wrap gap-2 border-t border-stone-200 pt-6">
        {game.isOrganizer ? (
          <DeleteButton
            action={deleteSantaGame.bind(null, game.id)}
            label="Delete game"
            confirmText={`Delete "${game.title}" for everyone?`}
          />
        ) : (
          isOpen && (
            <ActionButton
              action={leaveSantaGame.bind(null, game.id)}
              variant="danger"
              pendingLabel="Leaving…"
              confirmText={`Leave "${game.title}"?`}
            >
              Leave game
            </ActionButton>
          )
        )}
      </div>
    </div>
  );
}

function WaitingCard({ game }: { game: SantaGameView }) {
  const missing = MIN_SANTA_PARTICIPANTS - game.participants.length;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Shuffle aria-hidden className="size-5 text-amber-700" />
        Waiting for the draw
      </h2>
      {game.isOrganizer ? (
        <>
          <p className="text-stone-700">
            When everyone has joined, draw the names. After that nobody can join
            or leave, and each person sees only whom they give to — you too.
          </p>
          {missing > 0 ? (
            <p className="text-sm text-stone-600">
              Invite at least {missing} more{" "}
              {missing === 1 ? "person" : "people"} to draw names.
            </p>
          ) : (
            <div>
              <ActionButton
                action={drawSantaGame.bind(null, game.id)}
                pendingLabel="Drawing…"
                confirmText="Draw names now? People can't join after this."
              >
                <Shuffle aria-hidden className="size-4" />
                Draw names
              </ActionButton>
            </div>
          )}
        </>
      ) : (
        <p className="text-stone-700">
          {game.organizerName} will draw the names when everyone has joined.
          Meanwhile, pick the wishlist your Secret Santa will see.
        </p>
      )}
    </section>
  );
}

function AssignmentCard({ game }: { game: SantaGameView }) {
  const recipient = game.me.recipient;
  if (!recipient) {
    return (
      <section className="rounded-2xl border border-stone-200 bg-white p-5 text-stone-700">
        The names were drawn before you joined.
      </section>
    );
  }
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 p-6">
      <p className="flex items-center gap-2 text-sm font-medium tracking-wide text-rose-800 uppercase">
        <Gift aria-hidden className="size-4" />
        You&apos;re the Secret Santa for
      </p>
      <h2 className="text-3xl font-bold tracking-tight">{recipient.name}</h2>
      <p className="text-stone-700">
        Keep it secret.
        {game.budget !== null &&
          ` Stay within ${formatPrice(game.budget, game.currency)}.`}
      </p>
      {recipient.wishlist ? (
        <div>
          <Link
            href={`/s/${recipient.wishlist.shareId}`}
            className={linkButtonClass.primary}
          >
            Open {recipient.name}&apos;s wishlist
          </Link>
          <p className="mt-2 text-sm text-stone-600">
            Reserve a gift there: {recipient.name} won&apos;t see who reserved
            it.
          </p>
        </div>
      ) : (
        <p className="text-sm text-stone-600">
          {recipient.name} hasn&apos;t picked a wishlist yet. Check back later.
        </p>
      )}
    </section>
  );
}

function Participants({ game }: { game: SantaGameView }) {
  const canRemove = game.isOrganizer && game.status === "OPEN";
  return (
    <section
      aria-labelledby="participants-heading"
      className="flex flex-col gap-3"
    >
      <h2 id="participants-heading" className="text-lg font-semibold">
        Participants
      </h2>
      <ul className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white">
        {game.participants.map((p) => (
          <li
            key={p.id}
            className="flex items-center justify-between gap-3 px-4 py-3"
          >
            <span className="flex items-center gap-3">
              <span
                aria-hidden
                className="flex size-8 items-center justify-center rounded-full bg-stone-100 text-sm font-semibold text-stone-700"
              >
                {p.name.charAt(0).toUpperCase()}
              </span>
              <span className="font-medium">{p.name}</span>
              {p.isOrganizer && <Tag>Organizer</Tag>}
              {p.isMe && <Tag>You</Tag>}
            </span>
            {canRemove && !p.isOrganizer && (
              <ActionButton
                action={removeSantaParticipant.bind(null, game.id, p.id)}
                variant="secondary"
                pendingLabel="Removing…"
                confirmText={`Remove ${p.name} from the game?`}
                className="px-3 py-1"
              >
                <X aria-hidden className="size-4" />
                <span className="sr-only">Remove {p.name}</span>
              </ActionButton>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Exclusions({ game }: { game: SantaGameView }) {
  const nameOf = new Map(game.participants.map((p) => [p.id, p.name]));
  return (
    <section
      aria-labelledby="exclusions-heading"
      className="flex flex-col gap-3"
    >
      <div>
        <h2 id="exclusions-heading" className="text-lg font-semibold">
          Exclusions
        </h2>
        <p className="text-sm text-stone-600">
          People who shouldn&apos;t draw each other, for example a couple.
        </p>
      </div>
      {game.exclusions.length > 0 && (
        <ul className="flex flex-col gap-2">
          {game.exclusions.map((e) => {
            const pair = `${nameOf.get(e.participantAId)} and ${nameOf.get(e.participantBId)}`;
            return (
              <li
                key={e.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-2"
              >
                <span className="flex items-center gap-2 text-sm">
                  <Ban aria-hidden className="size-4 text-stone-400" />
                  {pair}
                </span>
                <ActionButton
                  action={removeSantaExclusion.bind(null, game.id, e.id)}
                  variant="secondary"
                  pendingLabel="Removing…"
                  className="px-3 py-1"
                >
                  <X aria-hidden className="size-4" />
                  <span className="sr-only">Remove exclusion {pair}</span>
                </ActionButton>
              </li>
            );
          })}
        </ul>
      )}
      <ExclusionForm
        gameId={game.id}
        participants={game.participants.map(({ id, name }) => ({ id, name }))}
      />
    </section>
  );
}

function Tag({ children }: { children: string }) {
  return (
    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">
      {children}
    </span>
  );
}
