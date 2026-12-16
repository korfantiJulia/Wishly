import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * Secret Santa data access. The secret is protected here, on the server:
 * a participant's query only ever selects *their own* recipient. Other
 * people's assignments are never read, so they can't leak into the page,
 * not even for the organizer.
 */

const displayName = (user: { name: string | null }) =>
  user.name?.trim() || "Someone";

export async function getMySantaGames(userId: string) {
  const rows = await prisma.santaParticipant.findMany({
    where: { userId },
    orderBy: { joinedAt: "desc" },
    select: {
      game: {
        select: {
          id: true,
          title: true,
          status: true,
          exchangeDate: true,
          organizerId: true,
          _count: { select: { participants: true } },
        },
      },
    },
  });
  return rows.map(({ game }) => ({
    id: game.id,
    title: game.title,
    status: game.status,
    exchangeDate: game.exchangeDate,
    isOrganizer: game.organizerId === userId,
    participantCount: game._count.participants,
  }));
}

/** The game as `userId` may see it, or null if they don't take part. */
export async function getSantaGameForUser(gameId: string, userId: string) {
  const game = await prisma.santaGame.findFirst({
    where: { id: gameId, participants: { some: { userId } } },
    select: {
      id: true,
      title: true,
      budget: true,
      currency: true,
      exchangeDate: true,
      inviteCode: true,
      status: true,
      organizerId: true,
      organizer: { select: { name: true } },
      participants: {
        orderBy: { joinedAt: "asc" },
        // No recipientId here: that's the secret.
        select: { id: true, userId: true, user: { select: { name: true } } },
      },
      exclusions: {
        select: { id: true, participantAId: true, participantBId: true },
      },
    },
  });
  if (!game) return null;

  const me = await prisma.santaParticipant.findUniqueOrThrow({
    where: { gameId_userId: { gameId, userId } },
    select: {
      id: true,
      wishlistId: true,
      recipient: {
        select: {
          user: { select: { name: true } },
          wishlist: { select: { title: true, shareId: true } },
        },
      },
    },
  });

  const isOrganizer = game.organizerId === userId;
  return {
    id: game.id,
    title: game.title,
    budget: game.budget === null ? null : game.budget.toNumber(),
    currency: game.currency,
    exchangeDate: game.exchangeDate,
    inviteCode: game.inviteCode,
    status: game.status,
    isOrganizer,
    organizerName: displayName(game.organizer),
    participants: game.participants.map((p) => ({
      id: p.id,
      name: displayName(p.user),
      isMe: p.userId === userId,
      isOrganizer: p.userId === game.organizerId,
    })),
    // Only the organizer manages exclusions.
    exclusions: isOrganizer ? game.exclusions : [],
    me: {
      participantId: me.id,
      wishlistId: me.wishlistId,
      recipient: me.recipient && {
        name: displayName(me.recipient.user),
        wishlist: me.recipient.wishlist,
      },
    },
  };
}

export type SantaGameView = NonNullable<
  Awaited<ReturnType<typeof getSantaGameForUser>>
>;

/** What the invite page shows before joining. */
export async function getSantaInvite(inviteCode: string, userId: string) {
  const game = await prisma.santaGame.findUnique({
    where: { inviteCode },
    select: {
      id: true,
      title: true,
      status: true,
      budget: true,
      currency: true,
      exchangeDate: true,
      organizer: { select: { name: true } },
      _count: { select: { participants: true } },
      participants: { where: { userId }, select: { id: true } },
    },
  });
  if (!game) return null;
  return {
    id: game.id,
    title: game.title,
    status: game.status,
    budget: game.budget === null ? null : game.budget.toNumber(),
    currency: game.currency,
    exchangeDate: game.exchangeDate,
    organizerName: displayName(game.organizer),
    participantCount: game._count.participants,
    alreadyJoined: game.participants.length > 0,
  };
}
