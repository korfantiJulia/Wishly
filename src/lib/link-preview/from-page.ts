import { z } from "zod";
import {
  type LinkPreview,
  currencyFromPriceText,
  isShopNameOnly,
  normalizeCurrency,
  parseLinkPreview,
  parsePrice,
  titleFromUrl,
  toAbsoluteHttpUrl,
} from "./parse";
import { isHttpUrl } from "@/lib/schemas";

/**
 * What the "Add to Wishly" bookmarklet sends from a shop page the user has
 * open in their own browser: a small HTML snippet (meta tags, JSON-LD,
 * microdata) and a few values read from the page body. It is user input like
 * any other, so it's validated and size-limited here.
 */
export const pageCaptureSchema = z.object({
  url: z.string().max(2000).refine(isHttpUrl),
  html: z.string().max(300_000),
  shop: z
    .object({
      title: z.string().max(1000).optional(),
      price: z.string().max(200).optional(),
      image: z.string().max(4000).optional(),
      /** document.title: the last resort, often just "Shop name". */
      pageTitle: z.string().max(1000).optional(),
    })
    .default({}),
});

export type PageCapture = z.infer<typeof pageCaptureSchema>;

/**
 * Same parser as the server-side preview, then the values read from the page
 * body fill whatever the structured data didn't have.
 */
export function previewFromCapture(capture: PageCapture): LinkPreview {
  const preview = parseLinkPreview(capture.html, capture.url);
  const { shop } = capture;

  // The snippet has no <title>, so preview.title comes from structured data
  // only; the visible heading beats the tab title, which is often the shop.
  const title =
    preview.title ??
    clean(shop.title) ??
    usefulPageTitle(shop.pageTitle, capture.url) ??
    titleFromUrl(capture.url);
  const imageUrl =
    preview.imageUrl ??
    (shop.image ? toAbsoluteHttpUrl(shop.image, capture.url) : null);

  let { price, currency } = preview;
  if (price === null && shop.price) {
    price = parsePrice(shop.price);
    const fromText = currencyFromPriceText(shop.price);
    if (price !== null && fromText) currency = normalizeCurrency(fromText);
  }

  return {
    title: title ? title.slice(0, 200) : null,
    imageUrl,
    price,
    currency,
  };
}

function usefulPageTitle(value: string | undefined, url: string) {
  const title = clean(value);
  return title && !isShopNameOnly(title, url) ? title : null;
}

function clean(value: string | undefined): string | null {
  const text = value?.replace(/\s+/g, " ").trim();
  return text ? text : null;
}
