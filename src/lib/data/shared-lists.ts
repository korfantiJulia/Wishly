import "server-only";
import { prisma } from "@/lib/prisma";
import {
  shapeItemsForGuest,
  shapeItemsForOwner,
} from "@/lib/reservations/view";
import { toWishItem } from "./wishlists";

const listFields = {
  id: true,
  title: true,
  description: true,
  eventDate: true,
  shareId: true,
  ownerId: true,
  owner: { select: { name: true } },
} as const;

/** Light query for metadata and the OG image: no items, no reservations. */
export async function getSharedListSummary(shareId: string) {
  return prisma.wishlist.findUnique({
    where: { shareId },
    select: {
      title: true,
      description: true,
      eventDate: true,
      owner: { select: { name: true } },
      _count: { select: { items: true } },
    },
  });
}

/**
 * Loads a list by its share id for the public page.
 *
 * The owner's query doesn't even select reservations, and the result is
 * shaped again before leaving the server: hiding them in the UI alone
 * would still send them to the browser (visible in DevTools).
 */
export async function getSharedList(
  shareId: string,
  viewer: { userId?: string; guestToken?: string },
) {
  const list = await prisma.wishlist.findUnique({
    where: { shareId },
    select: listFields,
  });
  if (!list) return null;

  const { ownerId, ...publicList } = list;
  const isOwner = viewer.userId === ownerId;

  if (isOwner) {
    const items = await prisma.wishItem.findMany({
      where: { wishlistId: list.id },
      orderBy: { createdAt: "asc" },
    });
    return {
      list: publicList,
      isOwner: true as const,
      items: shapeItemsForOwner(items.map(toWishItem)),
    };
  }

  const items = await prisma.wishItem.findMany({
    where: { wishlistId: list.id },
    orderBy: { createdAt: "asc" },
    include: { reservation: { select: { guestName: true, guestToken: true } } },
  });
  return {
    list: publicList,
    isOwner: false as const,
    items: shapeItemsForGuest(
      items.map((item) => ({
        ...toWishItem(item),
        reservation: item.reservation,
      })),
      viewer.guestToken,
    ),
  };
}

export type SharedGuestItem = Extract<
  NonNullable<Awaited<ReturnType<typeof getSharedList>>>,
  { isOwner: false }
>["items"][number];
