"use server";

import { requireUserId } from "@/lib/current-user";
import {
  LinkPreviewError,
  ShopBlockedError,
  fetchPageHtml,
} from "@/lib/link-preview/fetch-page";
import {
  type LinkPreview,
  isShopNameOnly,
  parseLinkPreview,
  titleFromUrl,
} from "@/lib/link-preview/parse";
import { isHttpUrl } from "@/lib/schemas";

export type LinkPreviewResult =
  | { ok: true; preview: LinkPreview & { url: string }; message?: string }
  | { ok: false; message: string };

export async function getLinkPreview(
  rawUrl: unknown,
): Promise<LinkPreviewResult> {
  // Only signed-in users may make our server fetch pages.
  await requireUserId();

  const url = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!isHttpUrl(url) || url.length > 2000) {
    return { ok: false, message: "Paste a link that starts with https://" };
  }

  try {
    const { html, finalUrl } = await fetchPageHtml(url);
    // Resolve relative image paths against the page we ended up on
    // after redirects, not the URL the user pasted.
    const preview = parseLinkPreview(html, finalUrl);
    if (!preview.title && !preview.imageUrl && preview.price === null) {
      return {
        ok: false,
        message:
          "We couldn't find gift details on this page. Fill them in below.",
      };
    }
    if (preview.title && isShopNameOnly(preview.title, finalUrl)) {
      // A captcha / anti-bot page: its title and image are the shop's logo.
      return fromLinkOnly(url);
    }
    return { ok: true, preview: { ...preview, url } };
  } catch (error) {
    if (error instanceof ShopBlockedError) return fromLinkOnly(url);
    if (error instanceof LinkPreviewError) {
      return {
        ok: false,
        message: `${error.message} Fill in the details below.`,
      };
    }
    console.error("Link preview failed", error);
    return {
      ok: false,
      message: "Something went wrong. Fill in the details below.",
    };
  }
}

/**
 * Fallback for shops that block automatic requests (Amazon, for example):
 * the page itself is out of reach, but the link often contains the name.
 */
function fromLinkOnly(url: string): LinkPreviewResult {
  const title = titleFromUrl(url);
  if (!title) {
    return {
      ok: false,
      message:
        "This shop doesn't allow automatic previews. Fill in the details below.",
    };
  }
  return {
    ok: true,
    preview: { title, imageUrl: null, price: null, currency: null, url },
    message:
      "This shop blocks automatic previews, so we could only take the name " +
      "from the link. Add the price yourself. For a photo, right-click the " +
      'product image in the shop, choose "Copy image address" and paste it ' +
      "into Image URL.",
  };
}
