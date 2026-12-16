import "server-only";
import { prisma } from "@/lib/prisma";
import type { WishItem as DbWishItem } from "@/generated/prisma/client";
import type { WishItem } from "@/types";

/**
 * Prisma returns `price` as a Decimal object, which can't be passed to
 * Client Components. Map DB rows to plain, serializable objects.
 */
export function toWishItem(item: DbWishItem): WishItem {
  return {
    id: item.id,
    wishlistId: item.wishlistId,
    title: item.title,
    url: item.url,
    imageUrl: item.imageUrl,
    price: item.price === null ? null : item.price.toNumber(),
    currency: item.currency,
    priority: item.priority,
    note: item.note,
    createdAt: item.createdAt,
  };
}

export async function getWishlistsByOwner(ownerId: string) {
  return prisma.wishlist.findMany({
    where: { ownerId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { items: true } } },
  });
}

/** Returns the list only if it belongs to `ownerId`, otherwise null. */
export async function getOwnedWishlist(id: string, ownerId: string) {
  const list = await prisma.wishlist.findFirst({
    where: { id, ownerId },
    include: { items: { orderBy: { createdAt: "asc" } } },
  });
  if (!list) return null;
  return { ...list, items: list.items.map(toWishItem) };
}

/** Returns the item only if its list belongs to `ownerId`, otherwise null. */
export async function getOwnedItem(itemId: string, ownerId: string) {
  const item = await prisma.wishItem.findFirst({
    where: { id: itemId, wishlist: { ownerId } },
  });
  return item ? toWishItem(item) : null;
}
