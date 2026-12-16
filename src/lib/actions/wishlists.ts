"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUserId } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import {
  type ActionResult,
  validationError,
  wishlistSchema,
} from "@/lib/schemas";

// Server Actions are public HTTP endpoints: never trust their arguments.
// Validate everything again with the same schema the form used.
const idSchema = z.string().min(1).max(64);

export async function createWishlist(input: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = wishlistSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const list = await prisma.wishlist.create({
    data: { ...parsed.data, ownerId: userId },
    select: { id: true },
  });

  revalidatePath("/lists");
  redirect(`/lists/${list.id}`);
}

export async function updateWishlist(
  listId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const userId = await requireUserId();
  const id = idSchema.parse(listId);
  const parsed = wishlistSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  // Filtering by ownerId makes the ownership check part of the query.
  const { count } = await prisma.wishlist.updateMany({
    where: { id, ownerId: userId },
    data: parsed.data,
  });
  if (count === 0) return { ok: false, message: "List not found." };

  revalidatePath("/lists");
  revalidatePath(`/lists/${id}`);
  redirect(`/lists/${id}`);
}

export async function deleteWishlist(listId: unknown): Promise<void> {
  const userId = await requireUserId();
  const id = idSchema.parse(listId);

  await prisma.wishlist.deleteMany({ where: { id, ownerId: userId } });

  revalidatePath("/lists");
  redirect("/lists");
}

/**
 * Creates a list without leaving the page (used by /add when the user has no
 * lists yet), so the gift they're adding isn't lost.
 */
export async function createQuickWishlist(
  title: unknown,
): Promise<{ ok: true; id: string; title: string } | ActionResult> {
  const userId = await requireUserId();
  const parsed = wishlistSchema.safeParse({
    title,
    description: "",
    eventDate: "",
  });
  if (!parsed.success) return validationError(parsed.error);

  const list = await prisma.wishlist.create({
    data: { ...parsed.data, ownerId: userId },
    select: { id: true, title: true },
  });
  revalidatePath("/lists");
  return { ok: true, ...list };
}
