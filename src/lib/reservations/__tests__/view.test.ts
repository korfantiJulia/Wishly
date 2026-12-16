import { describe, expect, it } from "vitest";
import {
  shapeItemsForGuest,
  shapeItemsForOwner,
  toReservationView,
} from "../view";

const reservation = { guestName: "Anna", guestToken: "token-anna" };

describe("toReservationView", () => {
  it("shows a free gift as free", () => {
    expect(toReservationView(null, "token-bob")).toEqual({ status: "free" });
  });

  it("tells other guests the gift is taken, without saying by whom", () => {
    expect(toReservationView(reservation, "token-bob")).toEqual({
      status: "reserved",
      byMe: false,
    });
  });

  it("treats a guest without a token as another guest", () => {
    expect(toReservationView(reservation, undefined)).toEqual({
      status: "reserved",
      byMe: false,
    });
  });

  it("lets the guest who reserved it recognise their reservation", () => {
    expect(toReservationView(reservation, "token-anna")).toEqual({
      status: "reserved",
      byMe: true,
      guestName: "Anna",
    });
  });
});

describe("shaping items", () => {
  const items = [
    { id: "1", title: "Camera", reservation },
    { id: "2", title: "Book", reservation: null },
  ];

  it("removes every trace of reservations for the owner", () => {
    const shaped = shapeItemsForOwner(items);

    expect(shaped).toEqual([
      { id: "1", title: "Camera" },
      { id: "2", title: "Book" },
    ]);
    // Even the serialized payload must not leak it.
    const json = JSON.stringify(shaped);
    expect(json).not.toContain("Anna");
    expect(json).not.toContain("token");
    expect(json).not.toContain("reserv");
  });

  it("never sends the guest token to the browser", () => {
    const shaped = shapeItemsForGuest(items, "token-anna");

    expect(shaped[0].reservation).toEqual({
      status: "reserved",
      byMe: true,
      guestName: "Anna",
    });
    expect(shaped[1].reservation).toEqual({ status: "free" });
    expect(JSON.stringify(shaped)).not.toContain("token-anna");
  });

  it("hides other guests' names", () => {
    const shaped = shapeItemsForGuest(items, "token-bob");
    expect(JSON.stringify(shaped)).not.toContain("Anna");
  });
});
