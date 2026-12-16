export type Priority = "LOW" | "MEDIUM" | "HIGH";

export type WishItem = {
  id: string;
  wishlistId: string;
  title: string;
  url: string | null;
  imageUrl: string | null;
  price: number | null;
  currency: string;
  priority: Priority;
  note: string | null;
  createdAt: Date;
};

export type Wishlist = {
  id: string;
  title: string;
  description: string | null;
  eventDate: Date | null;
  shareId: string;
  createdAt: Date;
};

export type WishlistWithItems = Wishlist & { items: WishItem[] };
