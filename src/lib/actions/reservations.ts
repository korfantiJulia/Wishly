"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { cancelReservation, createReservation } from "@/lib/data/reservations";
import { getGuestToken, getOrCreateGuestToken } from "@/lib/guest-token";
import { guestNameSchema } from "@/lib/schemas";

export type ReservationActionResult =
  { ok: true } | { ok: false; message: string };

const idSchema = z.string().min(1).max(64);

const messages = {
  not_found: "This gift no longer exists.",
  own_list: "This is your list — you can't reserve your own gifts.",
  already_reserved: "Someone has just reserved this gift.",
} as const;

export async function reserveItem(
  itemId: unknown,
  guestName: unknown,
): Promise<ReservationActionResult> {
  const id = idSchema.safeParse(itemId);
  const name = guestNameSchema.safeParse(guestName);
  if (!id.success) return { ok: false, message: messages.not_found };
  if (!name.success) {
    return { ok: false, message: name.error.issues[0].message };
  }

  const viewer = await getCurrentUser();
  const guestToken = await getOrCreateGuestToken();
  const result = await createReservation({
    itemId: id.data,
    guestName: name.data,
    guestToken,
    viewerUserId: viewer?.id,
  });

  // Refresh the page in every case: on a conflict the guest should see
  // that the gift is now taken.
  if (result.shareId) revalidatePath(`/s/${result.shareId}`);
  return result.ok
    ? { ok: true }
    : { ok: false, message: messages[result.reason] };
}

export async function cancelItemReservation(
  itemId: unknown,
): Promise<ReservationActionResult> {
  const id = idSchema.safeParse(itemId);
  const guestToken = await getGuestToken();
  if (!id.success || !guestToken) {
    return { ok: false, message: "This reservation isn't yours." };
  }

  const result = await cancelReservation({ itemId: id.data, guestToken });
  if (result.shareId) revalidatePath(`/s/${result.shareId}`);
  return result.ok
    ? { ok: true }
    : { ok: false, message: "This reservation isn't yours." };
}
