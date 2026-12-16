/**
 * Who sees what on the public list page.
 *
 *   owner             → no reservation info at all (keeps the surprise)
 *   guest, free gift  → { status: "free" }
 *   guest, reserved   → { status: "reserved", byMe: false }
 *   the guest who reserved it → { status: "reserved", byMe: true, guestName }
 *
 * The guest token and other guests' names never leave the server.
 * Pure functions: the rules are unit-tested without a database.
 */

export type ReservationView =
  | { status: "free" }
  | { status: "reserved"; byMe: false }
  | { status: "reserved"; byMe: true; guestName: string };

export type StoredReservation = {
  guestName: string;
  guestToken: string;
} | null;

export function toReservationView(
  reservation: StoredReservation,
  viewerGuestToken: string | undefined,
): ReservationView {
  if (!reservation) return { status: "free" };
  if (viewerGuestToken && reservation.guestToken === viewerGuestToken) {
    return { status: "reserved", byMe: true, guestName: reservation.guestName };
  }
  return { status: "reserved", byMe: false };
}

type ItemWithReservation<T> = T & { reservation?: StoredReservation };

/** Strips reservation data from items before they reach the owner's page. */
export function shapeItemsForOwner<T extends object>(
  items: ItemWithReservation<T>[],
): Omit<T, "reservation">[] {
  return items.map((item) => {
    const { reservation: _hidden, ...rest } = item;
    return rest as Omit<T, "reservation">;
  });
}

/** Replaces stored reservations with what this guest is allowed to see. */
export function shapeItemsForGuest<T extends object>(
  items: ItemWithReservation<T>[],
  viewerGuestToken: string | undefined,
): (Omit<T, "reservation"> & { reservation: ReservationView })[] {
  return items.map((item) => {
    const { reservation, ...rest } = item;
    return {
      ...(rest as Omit<T, "reservation">),
      reservation: toReservationView(reservation ?? null, viewerGuestToken),
    };
  });
}
