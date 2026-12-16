import type { WishItemFormValues, WishlistFormValues } from "@/lib/schemas";
import { CURRENCIES } from "@/lib/schemas";
import type { WishItem, Wishlist } from "@/types";

/** Converts stored values back into the strings a form works with. */
export function toWishlistFormValues(
  list: Pick<Wishlist, "title" | "description" | "eventDate">,
): WishlistFormValues {
  return {
    title: list.title,
    description: list.description ?? "",
    eventDate: list.eventDate ? list.eventDate.toISOString().slice(0, 10) : "",
  };
}

export function toItemFormValues(item: WishItem): WishItemFormValues {
  const currency = (CURRENCIES as readonly string[]).includes(item.currency)
    ? (item.currency as WishItemFormValues["currency"])
    : "UAH";
  return {
    title: item.title,
    url: item.url ?? "",
    imageUrl: item.imageUrl ?? "",
    price: item.price === null ? "" : String(item.price),
    currency,
    priority: item.priority,
    note: item.note ?? "",
  };
}
