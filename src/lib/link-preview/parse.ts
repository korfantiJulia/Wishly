import { type HTMLElement, parse } from "node-html-parser";

export type LinkPreview = {
  title: string | null;
  imageUrl: string | null;
  price: number | null;
  currency: string | null;
};

/**
 * Extracts product details from a shop page.
 *
 * Shops describe products in different ways, so we look at several sources,
 * from the most to the least reliable:
 *   1. Open Graph / product meta tags (og:title, product:price:amount…)
 *   2. JSON-LD structured data (<script type="application/ld+json">, @type Product)
 *   3. Microdata (itemprop="price")
 *   4. Known shop markup (Amazon has none of the above, only its own ids)
 *   5. Plain HTML (<title>)
 *
 * Pure function: no network, easy to unit-test with saved HTML pages.
 */
export function parseLinkPreview(html: string, pageUrl: string): LinkPreview {
  const root = parse(html, { comment: false });
  const meta = readMetaTags(root);
  const product = findJsonLdProduct(root);
  const offer = product ? firstOffer(product.offers) : null;

  const title =
    meta.get("og:title") ??
    meta.get("twitter:title") ??
    asText(product?.name) ??
    clean(firstMatch(root, SHOP_TITLE)?.textContent) ??
    clean(root.querySelector("title")?.textContent);

  const image =
    meta.get("og:image:secure_url") ??
    meta.get("og:image") ??
    meta.get("og:image:url") ??
    meta.get("twitter:image") ??
    meta.get("twitter:image:src") ??
    imageFromJsonLd(product?.image) ??
    clean(root.querySelector('[itemprop="image"]')?.getAttribute("content")) ??
    clean(root.querySelector('img[itemprop="image"]')?.getAttribute("src")) ??
    shopImage(root);

  const rawPrice =
    meta.get("product:price:amount") ??
    meta.get("og:price:amount") ??
    asText(offer?.price) ??
    asText(offer?.lowPrice) ??
    itempropValue(root, "price");
  const shopPrice = rawPrice
    ? null
    : clean(firstMatch(root, SHOP_PRICE)?.textContent);

  const rawCurrency =
    meta.get("product:price:currency") ??
    meta.get("og:price:currency") ??
    asText(offer?.priceCurrency) ??
    itempropValue(root, "priceCurrency") ??
    (shopPrice ? currencyFromPriceText(shopPrice) : null);

  return {
    title: title ? truncate(title, 200) : null,
    imageUrl: image ? toAbsoluteHttpUrl(image, pageUrl) : null,
    price: rawPrice
      ? parsePrice(rawPrice)
      : shopPrice
        ? parsePrice(shopPrice)
        : null,
    currency: rawCurrency ? normalizeCurrency(rawCurrency) : null,
  };
}

// Amazon's own markup (no Open Graph or JSON-LD on product pages).
// Price selectors are scoped to the main price block: the page lists many
// other prices (related products, used offers…).
// Also used by the "Add to Wishly" bookmarklet (src/lib/bookmarklet.ts), which
// reads these elements in the user's browser.
export const SHOP_TITLE = ["#productTitle"];
export const SHOP_IMAGE = ["#landingImage"];
export const SHOP_PRICE = [
  "#corePrice_feature_div .a-offscreen",
  "#corePriceDisplay_desktop_feature_div .a-offscreen",
  "#apex_desktop .a-offscreen",
];

function firstMatch(root: HTMLElement, selectors: string[]) {
  for (const selector of selectors) {
    const element = root.querySelector(selector);
    if (element) return element;
  }
  return null;
}

function shopImage(root: HTMLElement): string | null {
  const image = firstMatch(root, SHOP_IMAGE);
  // data-old-hires is the full-size picture; src may be a small placeholder.
  return (
    clean(image?.getAttribute("data-old-hires")) ??
    clean(image?.getAttribute("src"))
  );
}

/** "219,00zł" -> "PLN", "€19.99" -> "EUR". */
export function currencyFromPriceText(text: string): string | null {
  const symbol = text.replace(/[\d\s.,\u00a0]/g, "");
  return symbol ? normalizeCurrency(symbol) : null;
}

/** Collects <meta property|name="..." content="..."> into a map (first wins). */
function readMetaTags(root: HTMLElement): Map<string, string> {
  const map = new Map<string, string>();
  for (const tag of root.querySelectorAll("meta")) {
    const key = (
      tag.getAttribute("property") ??
      tag.getAttribute("name") ??
      tag.getAttribute("itemprop")
    )
      ?.trim()
      .toLowerCase();
    const content = clean(tag.getAttribute("content"));
    if (key && content && !map.has(key)) map.set(key, content);
  }
  return map;
}

type JsonObject = Record<string, unknown>;

function findJsonLdProduct(root: HTMLElement): JsonObject | null {
  for (const script of root.querySelectorAll(
    'script[type="application/ld+json"]',
  )) {
    let data: unknown;
    try {
      data = JSON.parse(script.textContent);
    } catch {
      continue; // Broken JSON-LD is common, just skip it.
    }
    const product = findProduct(data);
    if (product) return product;
  }
  return null;
}

/** JSON-LD can be an object, an array or a {"@graph": [...]} wrapper. */
function findProduct(data: unknown, depth = 0): JsonObject | null {
  if (depth > 5 || data === null || typeof data !== "object") return null;
  if (Array.isArray(data)) {
    for (const entry of data) {
      const found = findProduct(entry, depth + 1);
      if (found) return found;
    }
    return null;
  }
  const obj = data as JsonObject;
  const type = obj["@type"];
  const types = Array.isArray(type) ? type : [type];
  if (types.some((t) => typeof t === "string" && /product/i.test(t))) {
    return obj;
  }
  return findProduct(obj["@graph"], depth + 1);
}

function firstOffer(offers: unknown): JsonObject | null {
  if (Array.isArray(offers)) return firstOffer(offers[0]);
  if (offers && typeof offers === "object") {
    const obj = offers as JsonObject;
    // AggregateOffer may nest the real offers inside.
    if (obj.price === undefined && obj.lowPrice === undefined && obj.offers) {
      return firstOffer(obj.offers);
    }
    return obj;
  }
  return null;
}

function imageFromJsonLd(image: unknown): string | null {
  if (typeof image === "string") return clean(image);
  if (Array.isArray(image)) return imageFromJsonLd(image[0]);
  if (image && typeof image === "object") {
    return asText((image as JsonObject).url);
  }
  return null;
}

function itempropValue(root: HTMLElement, prop: string): string | null {
  const el = root.querySelector(`[itemprop="${prop}"]`);
  if (!el) return null;
  return clean(el.getAttribute("content")) ?? clean(el.textContent);
}

function asText(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return typeof value === "string" ? clean(value) : null;
}

function clean(value: string | null | undefined): string | null {
  const text = value?.replace(/\s+/g, " ").trim();
  return text ? text : null;
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/**
 * Turns "1 299,00 грн", "$1,299.99", "1.299,50" or "4500" into a number.
 * Returns null when the value doesn't look like a price.
 */
export function parsePrice(raw: string): number | null {
  // Keep digits and separators only (also drops currency symbols and NBSP).
  let value = raw.replace(/[^\d.,]/g, "");
  if (!/\d/.test(value)) return null;

  const lastComma = value.lastIndexOf(",");
  const lastDot = value.lastIndexOf(".");
  if (lastComma !== -1 && lastDot !== -1) {
    // Both present: the one that comes last is the decimal separator.
    const decimal = lastComma > lastDot ? "," : ".";
    const thousands = decimal === "," ? "." : ",";
    value = value.split(thousands).join("").replace(decimal, ".");
  } else if (lastComma !== -1) {
    // "1,299" is thousands; "99,90" is decimals.
    const decimals = value.length - lastComma - 1;
    value =
      decimals === 3 && value.indexOf(",") === lastComma
        ? value.replace(",", "")
        : value.split(",").join(".");
  }
  // Several dots left means they were thousand separators: "1.299.000".
  if ((value.match(/\./g) ?? []).length > 1) value = value.split(".").join("");

  const price = Number(value);
  if (!Number.isFinite(price) || price < 0 || price > 1e10) return null;
  return Math.round(price * 100) / 100;
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  "₴": "UAH",
  ГРН: "UAH",
  "ГРН.": "UAH",
  $: "USD",
  "€": "EUR",
  "£": "GBP",
  ZŁ: "PLN",
};

export function normalizeCurrency(raw: string): string | null {
  const value = raw.trim().toUpperCase();
  if (/^[A-Z]{3}$/.test(value)) return value;
  return CURRENCY_SYMBOLS[value] ?? null;
}

/** Resolves relative image paths ("/img/a.jpg", "//cdn…") against the page. */
export function toAbsoluteHttpUrl(value: string, base: string): string | null {
  try {
    const url = new URL(value, base);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

/**
 * True when a page title is just the shop's own name ("Amazon", "Amazon.pl").
 * Shops with anti-bot protection often answer automated requests with a
 * captcha or a generic page instead of the product. Its title and image are
 * the shop's branding, so filling them in as the gift would be wrong.
 */
export function isShopNameOnly(title: string, pageUrl: string): boolean {
  let host: string;
  try {
    host = new URL(pageUrl).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return false;
  }
  const simplify = (value: string) =>
    value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const labels = host.split(".");
  // "amazon.pl", "pl" and "amazon" all count as the shop's name.
  const candidates = new Set(labels.map(simplify));
  for (let i = 0; i < labels.length; i++) {
    candidates.add(simplify(labels.slice(i).join("")));
  }
  return candidates.has(simplify(title));
}

/**
 * Guesses a product name from the link itself, for shops that block
 * automatic requests. Many shops put a readable "slug" in the path:
 *   amazon.pl/LEGO-Pokémon-SMART-Play/dp/B0GK86VB5T -> "LEGO Pokémon SMART Play"
 * Picks the path segment with the most real words; IDs, query parameters
 * and short segments ("dp", "ref=…") are ignored.
 */
export function titleFromUrl(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  let best: string[] = [];
  for (const segment of url.pathname.split("/")) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      continue;
    }
    if (decoded.includes("=")) continue;
    const words = decoded
      .replace(/\.(html?|php|aspx?)$/i, "")
      .split(/[-_+\s]+/)
      .filter((word) => /\p{L}/u.test(word) && !looksLikeId(word));
    if (words.length > best.length) best = words;
  }

  if (best.length < 2) return null;
  const title = best.join(" ");
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/** "B0GK86VB5T", "p123456", "SKU12345": codes, not words. */
function looksLikeId(word: string): boolean {
  const digits = word.replace(/\D/g, "").length;
  return digits >= 3 && digits >= word.length / 3;
}
