import { describe, expect, it } from "vitest";
import { pageCaptureSchema, previewFromCapture } from "../from-page";

const url = "https://www.sephora.pl/p/blond-absolu---spray-818352.html";

describe("previewFromCapture (bookmarklet data)", () => {
  it("reads Open Graph and JSON-LD from the snippet", () => {
    const html = `
      <meta property="og:title" content="Blond Absolu Spray">
      <meta property="og:image" content="/img/818352.jpg">
      <script type="application/ld+json">
        {"@type":"Product","name":"x","offers":{"price":"159.00","priceCurrency":"PLN"}}
      </script>`;
    expect(previewFromCapture({ url, html, shop: {} })).toEqual({
      title: "Blond Absolu Spray",
      imageUrl: "https://www.sephora.pl/img/818352.jpg",
      price: 159,
      currency: "PLN",
    });
  });

  it("falls back to values read from the page body (Amazon)", () => {
    const capture = {
      url: "https://www.amazon.pl/dp/B0TEST",
      html: "",
      shop: {
        pageTitle: "Amazon.pl",
        title: "  LEGO Pokémon   72164 ",
        price: "219,00zł",
        image: "https://m.media-amazon.com/images/I/big.jpg",
      },
    };
    expect(previewFromCapture(capture)).toEqual({
      title: "LEGO Pokémon 72164",
      imageUrl: "https://m.media-amazon.com/images/I/big.jpg",
      price: 219,
      currency: "PLN",
    });
  });

  it("prefers structured data over the page body", () => {
    const html = '<meta property="og:title" content="From OG">';
    const preview = previewFromCapture({
      url,
      html,
      shop: { title: "From h1" },
    });
    expect(preview.title).toBe("From OG");
  });

  it("uses the tab title unless it's just the shop name", () => {
    const named = previewFromCapture({
      url,
      html: "",
      shop: { pageTitle: "Blond Absolu | Kérastase" },
    });
    expect(named.title).toBe("Blond Absolu | Kérastase");
    const shopOnly = previewFromCapture({
      url,
      html: "",
      shop: { pageTitle: "Sephora" },
    });
    expect(shopOnly.title).toMatch(/blond absolu/i);
  });

  it("uses the link itself when the page has no title", () => {
    const preview = previewFromCapture({ url, html: "", shop: {} });
    expect(preview.title).toMatch(/blond absolu/i);
  });

  it("ignores images that aren't http(s)", () => {
    const preview = previewFromCapture({
      url,
      html: "",
      shop: { image: "data:image/png;base64,AAAA" },
    });
    expect(preview.imageUrl).toBeNull();
  });

  it("rejects non-http pages and oversized snippets", () => {
    expect(
      pageCaptureSchema.safeParse({ url: "javascript:alert(1)", html: "" })
        .success,
    ).toBe(false);
    expect(
      pageCaptureSchema.safeParse({ url, html: "x".repeat(300_001) }).success,
    ).toBe(false);
    expect(pageCaptureSchema.safeParse({ url, html: "" }).success).toBe(true);
  });
});
