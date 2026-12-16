import type { WishlistWithItems } from "@/types";

export const mockWishlists: WishlistWithItems[] = [
  {
    id: "birthday-2027",
    title: "Birthday 2027",
    description: "Things I would be happy to get for my 30th birthday.",
    eventDate: new Date("2027-03-14"),
    shareId: "b7Kx2pQ9",
    createdAt: new Date("2026-12-01"),
    items: [
      {
        id: "item-1",
        wishlistId: "birthday-2027",
        title: "Film camera",
        url: "https://example.com/film-camera",
        imageUrl:
          "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800",
        price: 4500,
        currency: "UAH",
        priority: "HIGH",
        note: "Any 35mm point-and-shoot is fine.",
        createdAt: new Date("2026-12-01"),
      },
      {
        id: "item-2",
        wishlistId: "birthday-2027",
        title: "Ceramic coffee set",
        url: null,
        imageUrl:
          "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800",
        price: 1200,
        currency: "UAH",
        priority: "MEDIUM",
        note: null,
        createdAt: new Date("2026-12-02"),
      },
      {
        id: "item-3",
        wishlistId: "birthday-2027",
        title: "Book: The Design of Everyday Things",
        url: "https://example.com/book",
        imageUrl: null,
        price: 650,
        currency: "UAH",
        priority: "LOW",
        note: "Paperback edition, please.",
        createdAt: new Date("2026-12-03"),
      },
    ],
  },
  {
    id: "housewarming",
    title: "Housewarming",
    description: "We moved! A few things for the new flat.",
    eventDate: null,
    shareId: "h4Mn8vR2",
    createdAt: new Date("2026-12-05"),
    items: [
      {
        id: "item-4",
        wishlistId: "housewarming",
        title: "Indoor plant",
        url: null,
        imageUrl:
          "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800",
        price: 800,
        currency: "UAH",
        priority: "MEDIUM",
        note: "Something that survives low light.",
        createdAt: new Date("2026-12-05"),
      },
      {
        id: "item-5",
        wishlistId: "housewarming",
        title: "Wool throw blanket",
        url: "https://example.com/blanket",
        imageUrl:
          "https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?w=800",
        price: 2100,
        currency: "UAH",
        priority: "HIGH",
        note: null,
        createdAt: new Date("2026-12-05"),
      },
      {
        id: "item-6",
        wishlistId: "housewarming",
        title: "Board game night set",
        url: null,
        imageUrl: null,
        price: null,
        currency: "UAH",
        priority: "LOW",
        note: null,
        createdAt: new Date("2026-12-06"),
      },
    ],
  },
];

export function getMockWishlist(id: string) {
  return mockWishlists.find((list) => list.id === id);
}
