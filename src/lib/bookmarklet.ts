import { SHOP_IMAGE, SHOP_PRICE, SHOP_TITLE } from "./link-preview/parse";

/** Max size of the HTML snippet; it travels in the URL fragment. */
export const CAPTURE_HTML_LIMIT = 60_000;

/**
 * Builds the "Add to Wishly" bookmarklet.
 *
 * It runs in the user's own browser, on a shop page they opened themselves,
 * so it works for shops that block servers (Amazon, Sephora…). It collects
 * only what the parser needs — meta tags, the JSON-LD product, microdata and
 * a few known elements — and opens Wishly's /add page with that data in the
 * URL fragment. A fragment is never sent to a server, so the snippet doesn't
 * end up in access logs.
 *
 * Plain ES5 in a string on purpose: it must run on any page, untouched by
 * our bundler, and must not depend on anything outside itself.
 */
export function buildBookmarklet(origin: string): string {
  const selectors = {
    title: [...SHOP_TITLE, "h1"],
    price: SHOP_PRICE,
    image: SHOP_IMAGE,
  };

  const code = `(function () {
  var ORIGIN = ${JSON.stringify(origin)};
  var SEL = ${JSON.stringify(selectors)};
  var LIMIT = ${CAPTURE_HTML_LIMIT};
  function text(el) {
    return (el.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 500);
  }
  function shallow(el) {
    var copy = el.cloneNode(false);
    copy.textContent = text(el);
    return copy.outerHTML;
  }
  var parts = [];
  var metas = document.querySelectorAll("meta[property], meta[name], meta[itemprop]");
  for (var i = 0; i < metas.length; i++) parts.push(metas[i].outerHTML);
  var scripts = document.querySelectorAll('script[type="application/ld+json"]');
  for (var j = 0; j < scripts.length; j++) {
    var json = scripts[j].textContent || "";
    if (/product/i.test(json) && json.length < LIMIT) {
      parts.push('<script type="application/ld+json">' + json.replace(/<\\/script/gi, "<\\\\/script") + "</script>");
    }
  }
  ["price", "priceCurrency", "image"].forEach(function (prop) {
    var el = document.querySelector('[itemprop="' + prop + '"]');
    if (el) parts.push(shallow(el));
  });
  var shop = { pageTitle: document.title.slice(0, 500) };
  Object.keys(SEL).forEach(function (key) {
    for (var k = 0; k < SEL[key].length; k++) {
      var el = document.querySelector(SEL[key][k]);
      if (!el) continue;
      shop[key] = key === "image"
        ? el.getAttribute("data-old-hires") || el.currentSrc || el.src || ""
        : text(el);
      if (shop[key]) break;
    }
  });
  if (!shop.image) {
    var best = null, bestArea = 0, imgs = document.images;
    for (var m = 0; m < imgs.length && m < 300; m++) {
      var r = imgs[m].getBoundingClientRect();
      var area = r.width * r.height;
      if (r.width >= 200 && r.height >= 200 && area > bestArea) {
        best = imgs[m];
        bestArea = area;
      }
    }
    if (best) shop.image = best.currentSrc || best.src;
  }
  var html = parts.join("\\n");
  if (html.length > LIMIT) html = html.slice(0, LIMIT);
  var payload = JSON.stringify({ url: location.href, html: html, shop: shop });
  var target = ORIGIN + "/add#" + encodeURIComponent(payload);
  if (!window.open(target, "_blank")) location.href = target;
})();`;

  return "javascript:" + encodeURIComponent(code);
}
