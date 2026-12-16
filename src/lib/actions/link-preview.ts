"use server";

import { requireUserId } from "@/lib/current-user";
import { LinkPreviewError, fetchPageHtml } from "@/lib/link-preview/fetch-page";
import {
  type LinkPreview,
  isShopNameOnly,
  parseLinkPreview,
} from "@/lib/link-preview/parse";
import { isHttpUrl } from "@/lib/schemas";

export type LinkPreviewResult =
  | { ok: true; preview: LinkPreview & { url: string } }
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
      return {
        ok: false,
        message:
          "This shop doesn't allow automatic previews. Fill in the details below.",
      };
    }
    return { ok: true, preview: { ...preview, url } };
  } catch (error) {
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
