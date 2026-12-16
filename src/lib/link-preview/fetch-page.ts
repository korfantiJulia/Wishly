import "server-only";
import { lookup } from "node:dns/promises";
import { isPublicAddress } from "./network";

const TIMEOUT_MS = 6000;
const MAX_BYTES = 2 * 1024 * 1024; // Enough for the <head> of any shop page.
const MAX_REDIRECTS = 4;
/** Statuses anti-bot protection typically answers with. */
const BLOCKED_STATUSES = new Set([401, 403, 429]);

export class LinkPreviewError extends Error {}
/** The shop refused an automated request (anti-bot protection). */
export class ShopBlockedError extends LinkPreviewError {}

/**
 * Downloads a page's HTML for the link preview.
 *
 * The URL comes from a user, and the request runs on *our* server, so it must
 * not be usable to reach internal services (SSRF). Every hop (including
 * redirects) is checked to resolve to a public IP address.
 */
export async function fetchPageHtml(
  rawUrl: string,
): Promise<{ html: string; finalUrl: string }> {
  let url = new URL(rawUrl);
  const signal = AbortSignal.timeout(TIMEOUT_MS);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicHost(url);

    let response: Response;
    try {
      response = await fetch(url, {
        redirect: "manual",
        signal,
        headers: {
          // Some shops block requests without a browser-like UA.
          "User-Agent":
            "Mozilla/5.0 (compatible; WishlyBot/1.0; +https://github.com/)",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en,uk;q=0.9,ru;q=0.8",
        },
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new LinkPreviewError("The shop took too long to respond.");
      }
      throw new LinkPreviewError("Couldn't reach this website.");
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) break;
      url = new URL(location, url);
      continue;
    }

    if (BLOCKED_STATUSES.has(response.status)) {
      // Big shops often reject requests that don't come from a real browser
      // (anti-bot protection). That's not a bug on our side.
      throw new ShopBlockedError("This shop doesn't allow automatic previews.");
    }

    if (!response.ok) {
      throw new LinkPreviewError(
        `The website answered with an error (${response.status}).`,
      );
    }

    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("html")) {
      throw new LinkPreviewError("This link doesn't point to a web page.");
    }

    return { html: await readLimited(response, MAX_BYTES), finalUrl: url.href };
  }

  throw new LinkPreviewError("Too many redirects.");
}

async function assertPublicHost(url: URL) {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new LinkPreviewError("Only http and https links are supported.");
  }
  if (url.username || url.password) {
    throw new LinkPreviewError("Links with credentials are not supported.");
  }
  let addresses: { address: string }[];
  try {
    addresses = await lookup(url.hostname.replace(/^\[|\]$/g, ""), {
      all: true,
    });
  } catch {
    throw new LinkPreviewError("This website doesn't seem to exist.");
  }
  if (
    addresses.length === 0 ||
    !addresses.every((a) => isPublicAddress(a.address))
  ) {
    throw new LinkPreviewError("This address is not allowed.");
  }
}

/** Reads at most `limit` bytes, so a huge response can't exhaust memory. */
async function readLimited(response: Response, limit: number) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < limit) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  await reader.cancel().catch(() => {});
  return new TextDecoder("utf-8").decode(
    Buffer.concat(chunks).subarray(0, limit),
  );
}
