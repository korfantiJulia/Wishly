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
import { isBrowserPreviewEnabled } from "@/lib/link-preview/browser-job";
import {
  enqueueBrowserPreview,
  readBrowserPreview,
} from "@/lib/link-preview/queue";
import {
  pageCaptureSchema,
  previewFromCapture,
} from "@/lib/link-preview/from-page";
import { isHttpUrl } from "@/lib/schemas";

export type LinkPreviewResult =
  | {
      ok: true;
      preview: LinkPreview & { url: string };
      message?: string;
      /** Set when a background browser job will try to fill in the rest. */
      jobId?: string;
    }
  | { ok: false; message: string };

export async function getLinkPreview(
  rawUrl: unknown,
): Promise<LinkPreviewResult> {
  // Only signed-in users may make our server fetch pages.
  const userId = await requireUserId();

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
      return whenBlocked(url, userId);
    }
    return { ok: true, preview: { ...preview, url } };
  } catch (error) {
    if (error instanceof ShopBlockedError) return whenBlocked(url, userId);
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
 * Fallback for shops that block automatic requests (Amazon, for example).
 * The link itself often contains the product name, so that is filled in
 * right away. If the headless-browser worker is enabled, a background job
 * tries to get the price and photo too (see scripts/link-preview-worker.ts).
 */
async function whenBlocked(
  url: string,
  userId: string,
): Promise<LinkPreviewResult> {
  const title = titleFromUrl(url);
  const jobId = await tryEnqueue(url, userId);
  const preview = { title, imageUrl: null, price: null, currency: null, url };

  if (jobId) {
    return {
      ok: true,
      preview,
      jobId,
      message: "This shop blocks quick previews. Loading the price and photo…",
    };
  }
  if (!title) {
    return {
      ok: false,
      message:
        "This shop doesn't allow automatic previews. Fill in the details below.",
    };
  }
  return { ok: true, preview, message: MANUAL_HINT };
}

const MANUAL_HINT =
  "This shop blocks automatic previews, so we could only take the name " +
  "from the link. To get the price and photo too, use the Add to Wishly " +
  "button below on the product page.";

async function tryEnqueue(url: string, userId: string) {
  if (!isBrowserPreviewEnabled()) return null;
  try {
    return await enqueueBrowserPreview({ userId, url });
  } catch (error) {
    // The queue is an extra: if it's down, fall back to the manual hint.
    console.error("Couldn't enqueue a browser preview", error);
    return null;
  }
}

export type BrowserPreviewResult =
  | { status: "pending" }
  | { status: "done"; preview: LinkPreview }
  | { status: "failed"; message: string };

/** Polled by the form while the background browser job runs. */
export async function getBrowserPreview(
  jobId: unknown,
): Promise<BrowserPreviewResult> {
  const userId = await requireUserId();
  const failed = {
    status: "failed",
    message:
      "This shop blocks us, so we only took the name from the link. To get " +
      "the price and photo, use the Add to Wishly button below on the " +
      "product page.",
  } as const;

  if (typeof jobId !== "string" || !UUID.test(jobId)) return failed;
  try {
    const result = await readBrowserPreview(jobId, userId);
    if (result.status === "pending") return result;
    if (result.status === "done" && result.output.ok) {
      return { status: "done", preview: result.output.preview };
    }
  } catch (error) {
    console.error("Couldn't read a browser preview", error);
  }
  return failed;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Data sent by the "Add to Wishly" bookmarklet from a page the user has open
 * in their own browser. No request to the shop is made here, so it works for
 * shops that block servers.
 */
export async function previewFromPage(
  input: unknown,
): Promise<LinkPreviewResult> {
  await requireUserId();
  const parsed = pageCaptureSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "We couldn't read this page. Fill in the details below.",
    };
  }
  const preview = previewFromCapture(parsed.data);
  return { ok: true, preview: { ...preview, url: parsed.data.url } };
}
