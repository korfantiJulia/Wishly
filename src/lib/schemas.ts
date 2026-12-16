import { z } from "zod";

/**
 * One schema per form, shared by the client (react-hook-form) and the server
 * (Server Actions). The *input* type is what the form holds (strings),
 * the *output* type is what we store (nulls, numbers, dates).
 */

/** Optional text field: "" or whitespace becomes null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters`)
    .transform((value) => (value === "" ? null : value));

const optionalHttpUrl = z
  .string()
  .trim()
  .max(2000, "URL is too long")
  .refine((value) => value === "" || isHttpUrl(value), {
    message: "Enter a valid link starting with http:// or https://",
  })
  .transform((value) => (value === "" ? null : value));

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const CURRENCIES = ["UAH", "USD", "EUR", "GBP", "PLN"] as const;
export const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;

/** "" or "YYYY-MM-DD" from <input type="date"> -> Date (UTC midnight) or null. */
const optionalDate = z
  .string()
  .trim()
  .refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), {
    message: "Pick a valid date",
  })
  .transform((value) => (value === "" ? null : new Date(`${value}T00:00:00Z`)))
  .refine((date) => date === null || !Number.isNaN(date.getTime()), {
    message: "Pick a valid date",
  });

/** "" or "1200" / "99,90" -> number or null. */
const optionalPrice = z
  .string()
  .trim()
  .transform((value) => value.replace(",", "."))
  .refine((value) => value === "" || /^\d{1,10}(\.\d{1,2})?$/.test(value), {
    message: "Enter a price like 1200 or 99.90",
  })
  .transform((value) => (value === "" ? null : Number(value)));

export const wishlistSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give your list a name")
    .max(100, "Must be at most 100 characters"),
  description: optionalText(500),
  eventDate: optionalDate,
});

export const wishItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "What's the gift called?")
    .max(200, "Must be at most 200 characters"),
  url: optionalHttpUrl,
  imageUrl: optionalHttpUrl,
  price: optionalPrice,
  currency: z.enum(CURRENCIES),
  priority: z.enum(PRIORITIES),
  note: optionalText(500),
});

export const santaGameSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give your game a name")
    .max(100, "Must be at most 100 characters"),
  budget: optionalPrice,
  currency: z.enum(CURRENCIES),
  exchangeDate: optionalDate,
});

export type WishlistFormValues = z.input<typeof wishlistSchema>;
export type WishlistData = z.output<typeof wishlistSchema>;
export type WishItemFormValues = z.input<typeof wishItemSchema>;
export type WishItemData = z.output<typeof wishItemSchema>;
export type SantaGameFormValues = z.input<typeof santaGameSchema>;
export type SantaGameData = z.output<typeof santaGameSchema>;

/** Result returned by Server Actions to the form. */
export type ActionResult =
  | { ok: true }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };

export function validationError(error: z.ZodError): ActionResult {
  return {
    ok: false,
    message: "Please fix the highlighted fields.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]>,
  };
}

export const guestNameSchema = z
  .string()
  .trim()
  .min(1, "Tell the others who you are")
  .max(50, "Must be at most 50 characters");
