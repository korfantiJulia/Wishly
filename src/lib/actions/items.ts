"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUserId } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";
import {
  type ActionResult,
  validationError,
  wishItemSchema,
} from "@/lib/schemas";

const idSchema = z.string().min(1).max(64);

export async function createItem(
  listId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const userId = await requireUserId();
  const wishlistId = idSchema.parse(listId);
  const parsed = wishItemSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const list = await prisma.wishlist.findFirst({
    where: { id: wishlistId, ownerId: userId },
    select: { id: true },
  });
  if (!list) return { ok: false, message: "List not found." };

  await prisma.wishItem.create({ data: { ...parsed.data, wishlistId } });

  revalidatePath(`/lists/${wishlistId}`);
  redirect(`/lists/${wishlistId}`);
}

export async function updateItem(
  itemId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const userId = await requireUserId();
  const id = idSchema.parse(itemId);
  const parsed = wishItemSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const item = await prisma.wishItem.findFirst({
    where: { id, wishlist: { ownerId: userId } },
    select: { wishlistId: true },
  });
  if (!item) return { ok: false, message: "Gift not found." };

  await prisma.wishItem.update({ where: { id }, data: parsed.data });

  revalidatePath(`/lists/${item.wishlistId}`);
  redirect(`/lists/${item.wishlistId}`);
}

export async function deleteItem(itemId: unknown): Promise<void> {
  const userId = await requireUserId();
  const id = idSchema.parse(itemId);

  const item = await prisma.wishItem.findFirst({
    where: { id, wishlist: { ownerId: userId } },
    select: { wishlistId: true },
  });
  if (!item) return;

  await prisma.wishItem.delete({ where: { id } });
  revalidatePath(`/lists/${item.wishlistId}`);
}
