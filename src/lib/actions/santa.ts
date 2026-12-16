"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { requireUserId } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import { drawAssignments } from "@/lib/santa/draw";
import { MIN_SANTA_PARTICIPANTS } from "@/lib/santa/rules";
import {
  type ActionResult,
  santaGameSchema,
  validationError,
} from "@/lib/schemas";

const idSchema = z.string().min(1).max(64);

/** Thrown inside a transaction to roll it back with a message for the user. */
class SantaError extends Error {}

const fail = (message: string): ActionResult => ({ ok: false, message });

/**
 * Runs `fn` in a transaction that first locks the game's row. Joining,
 * leaving and the draw all go through here, so they can't interleave:
 * nobody can join in the middle of a draw and end up without a pair.
 */
async function withLockedGame<T>(
  gameId: string,
  fn: (
    tx: Prisma.TransactionClient,
    game: { status: "OPEN" | "DRAWN"; organizerId: string },
  ) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    const [game] = await tx.$queryRaw<
      { status: "OPEN" | "DRAWN"; organizerId: string }[]
    >`SELECT "status", "organizerId" FROM "SantaGame" WHERE "id" = ${gameId} FOR UPDATE`;
    if (!game) throw new SantaError("This game doesn't exist anymore.");
    return fn(tx, game);
  });
}

/** Turns expected errors into a result for the form; rethrows the rest. */
async function run(action: () => Promise<void>): Promise<ActionResult> {
  try {
    await action();
    return { ok: true };
  } catch (error) {
    if (error instanceof SantaError) return fail(error.message);
    throw error;
  }
}

function refresh(gameId: string) {
  revalidatePath("/santa");
  revalidatePath(`/santa/${gameId}`);
}

export async function createSantaGame(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = santaGameSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  // The organizer takes part in their own game.
  const game = await prisma.santaGame.create({
    data: {
      ...parsed.data,
      organizerId: userId,
      participants: { create: { userId } },
    },
    select: { id: true },
  });

  revalidatePath("/santa");
  redirect(`/santa/${game.id}`);
}

export async function joinSantaGame(
  inviteCode: unknown,
): Promise<ActionResult> {
  const userId = await requireUserId();
  const code = idSchema.safeParse(inviteCode);
  if (!code.success) return fail("This invite link is broken.");

  const game = await prisma.santaGame.findUnique({
    where: { inviteCode: code.data },
    select: { id: true },
  });
  if (!game) return fail("This invite link is broken.");

  const result = await run(() =>
    withLockedGame(game.id, async (tx, { status }) => {
      const existing = await tx.santaParticipant.findUnique({
        where: { gameId_userId: { gameId: game.id, userId } },
        select: { id: true },
      });
      if (existing) return; // joining twice is fine
      if (status !== "OPEN") {
        throw new SantaError("The names have already been drawn.");
      }
      await tx.santaParticipant.create({ data: { gameId: game.id, userId } });
    }),
  );
  if (!result.ok) return result;

  refresh(game.id);
  redirect(`/santa/${game.id}`);
}

export async function leaveSantaGame(gameId: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const id = idSchema.parse(gameId);

  const result = await run(() =>
    withLockedGame(id, async (tx, game) => {
      if (game.organizerId === userId) {
        throw new SantaError("The organizer can delete the game instead.");
      }
      if (game.status !== "OPEN") {
        throw new SantaError("You can't leave after the draw.");
      }
      await tx.santaParticipant.deleteMany({ where: { gameId: id, userId } });
    }),
  );
  if (!result.ok) return result;

  refresh(id);
  redirect("/santa");
}

export async function removeSantaParticipant(
  gameId: unknown,
  participantId: unknown,
): Promise<ActionResult> {
  const userId = await requireUserId();
  const id = idSchema.parse(gameId);
  const participant = idSchema.parse(participantId);

  const result = await run(() =>
    withLockedGame(id, async (tx, game) => {
      if (game.organizerId !== userId) {
        throw new SantaError("Only the organizer can do this.");
      }
      if (game.status !== "OPEN") {
        throw new SantaError("The names have already been drawn.");
      }
      await tx.santaParticipant.deleteMany({
        // Never the organizer themselves.
        where: { id: participant, gameId: id, NOT: { userId } },
      });
    }),
  );
  refresh(id);
  return result;
}

export async function deleteSantaGame(gameId: unknown): Promise<void> {
  const userId = await requireUserId();
  const id = idSchema.parse(gameId);
  await prisma.santaGame.deleteMany({ where: { id, organizerId: userId } });
  revalidatePath("/santa");
  redirect("/santa");
}

/** Which of *my* wishlists my Secret Santa will see ("" = none). */
export async function setSantaWishlist(
  gameId: unknown,
  wishlistId: unknown,
): Promise<ActionResult> {
  const userId = await requireUserId();
  const id = idSchema.parse(gameId);
  const listId = z.union([z.literal(""), idSchema]).parse(wishlistId);

  if (listId) {
    const owned = await prisma.wishlist.count({
      where: { id: listId, ownerId: userId },
    });
    if (!owned) return fail("List not found.");
  }
  const { count } = await prisma.santaParticipant.updateMany({
    where: { gameId: id, userId },
    data: { wishlistId: listId || null },
  });
  if (!count) return fail("You're not in this game.");

  refresh(id);
  return { ok: true };
}

export async function addSantaExclusion(
  gameId: unknown,
  firstId: unknown,
  secondId: unknown,
): Promise<ActionResult> {
  const userId = await requireUserId();
  const id = idSchema.parse(gameId);
  const a = idSchema.safeParse(firstId);
  const b = idSchema.safeParse(secondId);
  if (!a.success || !b.success) return fail("Pick two people.");
  if (a.data === b.data) return fail("Pick two different people.");
  // Each pair is stored once, in a fixed order.
  const [participantAId, participantBId] = [a.data, b.data].sort();

  const result = await run(() =>
    withLockedGame(id, async (tx, game) => {
      if (game.organizerId !== userId) {
        throw new SantaError("Only the organizer can do this.");
      }
      if (game.status !== "OPEN") {
        throw new SantaError("The names have already been drawn.");
      }
      const found = await tx.santaParticipant.count({
        where: { gameId: id, id: { in: [participantAId, participantBId] } },
      });
      if (found !== 2) throw new SantaError("Pick two people from this game.");
      await tx.santaExclusion.upsert({
        where: {
          participantAId_participantBId: { participantAId, participantBId },
        },
        create: { gameId: id, participantAId, participantBId },
        update: {},
      });
    }),
  );
  refresh(id);
  return result;
}

export async function removeSantaExclusion(
  gameId: unknown,
  exclusionId: unknown,
): Promise<ActionResult> {
  const userId = await requireUserId();
  const id = idSchema.parse(gameId);
  const exclusion = idSchema.parse(exclusionId);

  const result = await run(() =>
    withLockedGame(id, async (tx, game) => {
      if (game.organizerId !== userId) {
        throw new SantaError("Only the organizer can do this.");
      }
      if (game.status !== "OPEN") {
        throw new SantaError("The names have already been drawn.");
      }
      await tx.santaExclusion.deleteMany({
        where: { id: exclusion, gameId: id },
      });
    }),
  );
  refresh(id);
  return result;
}

export async function drawSantaGame(gameId: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const id = idSchema.parse(gameId);

  const result = await run(() =>
    withLockedGame(id, async (tx, game) => {
      if (game.organizerId !== userId) {
        throw new SantaError("Only the organizer can draw names.");
      }
      if (game.status !== "OPEN") {
        throw new SantaError("The names have already been drawn.");
      }

      const participants = await tx.santaParticipant.findMany({
        where: { gameId: id },
        select: { id: true },
      });
      if (participants.length < MIN_SANTA_PARTICIPANTS) {
        throw new SantaError(
          `You need at least ${MIN_SANTA_PARTICIPANTS} people to draw names.`,
        );
      }
      const exclusions = await tx.santaExclusion.findMany({
        where: { gameId: id },
        select: { participantAId: true, participantBId: true },
      });

      const draw = drawAssignments(
        participants.map((p) => p.id),
        exclusions.map((e) => [e.participantAId, e.participantBId] as const),
      );
      if (!draw) {
        throw new SantaError(
          "These exclusions make a draw impossible. Remove one and try again.",
        );
      }

      for (const [giver, recipient] of draw) {
        await tx.santaParticipant.update({
          where: { id: giver },
          data: { recipientId: recipient },
        });
      }
      await tx.santaGame.update({
        where: { id },
        data: { status: "DRAWN", drawnAt: new Date() },
      });
    }),
  );
  refresh(id);
  return result;
}
