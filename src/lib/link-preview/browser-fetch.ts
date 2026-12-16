import type { Browser, Request } from "playwright-core";
import { BLOCKED_STATUSES, LinkPreviewError, ShopBlockedError } from "./errors";
import { assertPublicHost } from "./network";

const TIMEOUT_MS = 15_000;
const MAX_HTML_CHARS = 3 * 1024 * 1024;

/**
 * Opens a page in a headless browser and returns its HTML. Used only by the
 * worker, as a fallback for shops that block a plain fetch().
 *
 * Kept as cheap as possible:
 *  - JavaScript is off: the shops we target render product data on the server.
 *  - Only the main document is downloaded. Images, CSS, fonts, scripts,
 *    iframes and XHR are aborted before they reach the network.
 *  - A fresh context (cookies, cache) per page, closed right after.
 *
 * SSRF: the start URL and every request we let through are checked to
 * resolve to public IPs. Two gaps remain, so run the worker in a network
 * without access to internal services:
 *  - Chromium follows HTTP redirects on its own, and Playwright doesn't route
 *    them. We check the final URL, but the request has already been made.
 *  - Chromium resolves DNS itself, after our check (DNS rebinding).
 */
export async function fetchPageWithBrowser(
  browser: Browser,
  rawUrl: string,
): Promise<{ html: string; finalUrl: string }> {
  await assertPublicHost(new URL(rawUrl));

  const context = await browser.newContext({
    javaScriptEnabled: false,
    userAgent: chromeUserAgent(browser.version()),
    locale: "en-US",
    serviceWorkers: "block",
    acceptDownloads: false,
  });

  try {
    const page = await context.newPage();
    await context.route("**/*", async (route) => {
      const request = route.request();
      if (!isMainDocument(request, page.mainFrame())) return route.abort();
      try {
        await assertPublicHost(new URL(request.url()));
      } catch {
        return route.abort("addressunreachable");
      }
      return route.continue();
    });

    let response;
    try {
      response = await page.goto(rawUrl, {
        waitUntil: "domcontentloaded",
        timeout: TIMEOUT_MS,
      });
    } catch {
      throw new LinkPreviewError("The shop page didn't load.");
    }

    const finalUrl = page.url();
    // Redirects aren't routed (see above): at least never return their data.
    await assertPublicHost(new URL(finalUrl));

    const status = response?.status() ?? 0;
    if (BLOCKED_STATUSES.has(status)) {
      throw new ShopBlockedError("The shop blocked the browser too.");
    }
    if (status >= 400) {
      throw new LinkPreviewError(`The website answered with ${status}.`);
    }

    const html = await page.content();
    return { html: html.slice(0, MAX_HTML_CHARS), finalUrl };
  } finally {
    await context.close();
  }
}

function isMainDocument(
  request: Request,
  mainFrame: ReturnType<Request["frame"]>,
) {
  if (request.resourceType() !== "document") return false;
  try {
    return request.frame() === mainFrame;
  } catch {
    return false; // service worker requests have no frame
  }
}

/**
 * Headless Chromium says "HeadlessChrome" in its user agent, which shops
 * reject. Use the regular desktop Chrome string for the same version.
 */
function chromeUserAgent(version: string) {
  const major = version.split(".")[0];
  return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${major}.0.0.0 Safari/537.36`;
}
