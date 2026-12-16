import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  currencyFromPriceText,
  isShopNameOnly,
  normalizeCurrency,
  parseLinkPreview,
  parsePrice,
  titleFromUrl,
  toAbsoluteHttpUrl,
} from "../parse";

const fixture = (name: string) =>
  readFileSync(join(__dirname, "fixtures", name), "utf8");

describe("parseLinkPreview", () => {
  it("reads Amazon's own product markup", () => {
    expect(
      parseLinkPreview(
        fixture("amazon-like.html"),
        "https://www.amazon.pl/dp/X",
      ),
    ).toEqual({
      title: "Wooden Train Set 42",
      imageUrl: "https://m.media-amazon.com/images/I/train._SL1500_.jpg",
      price: 219,
      currency: "PLN",
    });
  });

  it("reads Open Graph and product meta tags", () => {
    const result = parseLinkPreview(
      fixture("open-graph.html"),
      "https://example-shop.ua/p/ektar-h35",
    );

    expect(result).toEqual({
      title: "Плівкова камера Kodak Ektar H35 & ремінець",
      // Protocol-relative URL is resolved against the page.
      imageUrl: "https://cdn.example-shop.ua/images/ektar-h35.jpg",
      price: 2899,
      currency: "UAH",
    });
  });

  it("finds a Product inside a JSON-LD @graph and skips broken JSON-LD", () => {
    const result = parseLinkPreview(
      fixture("json-ld-graph.html"),
      "https://cozy.example/products/blanket",
    );

    expect(result).toEqual({
      title: "Wool Throw Blanket, Oatmeal",
      imageUrl: "https://cozy.example/media/blanket-oatmeal.webp",
      price: 89.5,
      currency: "EUR",
    });
  });

  it("falls back to microdata (itemprop)", () => {
    const result = parseLinkPreview(
      fixture("microdata.html"),
      "https://shop.example/pour-over",
    );

    expect(result).toEqual({
      title: "Ceramic Pour-Over Set",
      imageUrl: "https://images.example.com/pour-over.jpg",
      price: 1299.99,
      currency: "USD",
    });
  });

  it("uses <title> when there is no product data", () => {
    const result = parseLinkPreview(
      fixture("title-only.html"),
      "https://example.com",
    );

    expect(result).toEqual({
      title: "Just a page",
      imageUrl: null,
      price: null,
      currency: null,
    });
  });

  it("returns nulls for a page without any metadata", () => {
    expect(parseLinkPreview(fixture("empty.html"), "https://x.dev")).toEqual({
      title: null,
      imageUrl: null,
      price: null,
      currency: null,
    });
  });

  it("does not crash on garbage input", () => {
    expect(() =>
      parseLinkPreview("<<<>>><meta content=", "https://x.dev"),
    ).not.toThrow();
  });

  it("ignores non-http image URLs", () => {
    const html = `<meta property="og:image" content="javascript:alert(1)">`;
    expect(parseLinkPreview(html, "https://x.dev").imageUrl).toBeNull();
  });

  it("truncates very long titles", () => {
    const html = `<title>${"a".repeat(500)}</title>`;
    expect(parseLinkPreview(html, "https://x.dev").title).toHaveLength(200);
  });
});

describe("parsePrice", () => {
  it.each([
    ["4500", 4500],
    ["2 899,00 грн", 2899],
    ["$1,299.99", 1299.99],
    ["1.299,50 €", 1299.5],
    ["1,299", 1299],
    ["99,90", 99.9],
    ["1.299.000", 1299000],
    [" 1 200 ₴", 1200],
  ])("parses %j as %d", (raw, expected) => {
    expect(parsePrice(raw)).toBe(expected);
  });

  it.each(["", "free", "—", "N/A"])("returns null for %j", (raw) => {
    expect(parsePrice(raw)).toBeNull();
  });
});

describe("normalizeCurrency", () => {
  it.each([
    ["uah", "UAH"],
    ["₴", "UAH"],
    ["грн", "UAH"],
    ["$", "USD"],
    ["€", "EUR"],
    ["bitcoins", null],
  ])("maps %j to %j", (raw, expected) => {
    expect(normalizeCurrency(raw)).toBe(expected);
  });
});

describe("toAbsoluteHttpUrl", () => {
  it("resolves relative paths", () => {
    expect(toAbsoluteHttpUrl("/a.jpg", "https://shop.ua/p/1")).toBe(
      "https://shop.ua/a.jpg",
    );
  });

  it("rejects other protocols", () => {
    expect(toAbsoluteHttpUrl("data:image/png;base64,xx", "https://a.b")).toBe(
      null,
    );
  });
});

describe("isShopNameOnly", () => {
  const url = "https://www.amazon.pl/LEGO-Pokemon/dp/B0GK86VB5T";

  it.each(["Amazon", "Amazon.pl", "  amazon.PL "])(
    "detects the shop name %j",
    (title) => {
      expect(isShopNameOnly(title, url)).toBe(true);
    },
  );

  it("accepts real product titles", () => {
    expect(isShopNameOnly("LEGO Pokémon SMART Play", url)).toBe(false);
    expect(isShopNameOnly("Amazon Kindle Paperwhite", url)).toBe(false);
  });

  it("handles multi-part domains", () => {
    expect(
      isShopNameOnly("Example.co.uk", "https://shop.example.co.uk/x"),
    ).toBe(true);
  });
});

describe("titleFromUrl", () => {
  it("reads the product name from an Amazon link", () => {
    expect(
      titleFromUrl(
        "https://www.amazon.pl/LEGO-Pok%C3%A9mon-SMART-Play-Interaktywna/dp/B0GK86VB5T/ref=asc_df_B0GK86VB5T?psc=1",
      ),
    ).toBe("LEGO Pokémon SMART Play Interaktywna");
  });

  it("drops ids and file extensions", () => {
    expect(
      titleFromUrl(
        "https://shop.example/catalog/wooden-toy-train-p123456.html",
      ),
    ).toBe("Wooden toy train");
  });

  it("returns null when the link has no readable name", () => {
    expect(titleFromUrl("https://shop.example/item/123456")).toBeNull();
    expect(titleFromUrl("https://shop.example/")).toBeNull();
    expect(titleFromUrl("not a url")).toBeNull();
  });
});

describe("currencyFromPriceText", () => {
  it.each([
    ["219,00zł", "PLN"],
    ["€19.99", "EUR"],
    ["1 299 ₴", "UAH"],
    ["$5", "USD"],
    ["42", null],
    ["12 ¥¥", null],
  ])("%s -> %s", (text, currency) => {
    expect(currencyFromPriceText(text)).toBe(currency);
  });
});
