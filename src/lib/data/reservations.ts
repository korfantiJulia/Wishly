import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type ReserveResult =
  | { ok: true; shareId: string }
  | {
      ok: false;
      reason: "not_found" | "own_list" | "already_reserved";
      shareId?: string;
    };

export async function createReservation(input: {
  itemId: string;
  guestName: string;
  guestToken: string;
  viewerUserId?: string;
}): Promise<ReserveResult> {
  const item = await prisma.wishItem.findUnique({
    where: { id: input.itemId },
    select: { wishlist: { select: { ownerId: true, shareId: true } } },
  });
  if (!item) return { ok: false, reason: "not_found" };

  const { ownerId, shareId } = item.wishlist;
  // The owner must not be able to probe which gifts are taken.
  if (input.viewerUserId === ownerId) {
    return { ok: false, reason: "own_list", shareId };
  }

  try {
    // No "check, then insert": two guests could both pass the check.
    // We just insert and let the unique index on itemId pick the winner.
    await prisma.reservation.create({
      data: {
        itemId: input.itemId,
        guestName: input.guestName,
        guestToken: input.guestToken,
      },
    });
    return { ok: true, shareId };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002" // unique constraint violation
    ) {
      return { ok: false, reason: "already_reserved", shareId };
    }
    throw error;
  }
}

export type CancelResult =
  | { ok: true; shareId: string }
  | { ok: false; reason: "not_found"; shareId?: string };

/** Only the guest whose token made the reservation can cancel it. */
export async function cancelReservation(input: {
  itemId: string;
  guestToken: string;
}): Promise<CancelResult> {
  const item = await prisma.wishItem.findUnique({
    where: { id: input.itemId },
    select: { wishlist: { select: { shareId: true } } },
  });
  if (!item) return { ok: false, reason: "not_found" };

  const { count } = await prisma.reservation.deleteMany({
    where: { itemId: input.itemId, guestToken: input.guestToken },
  });
  return count > 0
    ? { ok: true, shareId: item.wishlist.shareId }
    : { ok: false, reason: "not_found", shareId: item.wishlist.shareId };
}
