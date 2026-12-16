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

export async function getWishlists() {
  return prisma.wishlist.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { items: true } } },
  });
}

export async function getWishlist(id: string) {
  const list = await prisma.wishlist.findUnique({
    where: { id },
    include: { items: { orderBy: { createdAt: "asc" } } },
  });
  if (!list) return null;
  return { ...list, items: list.items.map(toWishItem) };
}
