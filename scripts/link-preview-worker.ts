/**
 * Headless-browser worker for link previews.
 *
 *   npm run worker:preview
 *
 * The web app enqueues a job (pg-boss, stored in Postgres) when a shop blocks
 * the plain fetch(). This separate process opens the page in Chromium, parses
 * it with the same parser as the app and stores the result on the job.
 *
 * Why a separate process: Chromium is heavy and can hang or crash. Outside
 * Next.js it can't slow the site down, its concurrency is capped, and the
 * site itself can stay on serverless hosting where Chromium doesn't run.
 */
import "dotenv/config";
import { PgBoss } from "pg-boss";
import { type Browser, chromium } from "playwright-core";
import {
  BROWSER_PREVIEW_QUEUE,
  BROWSER_PREVIEW_QUEUE_OPTIONS,
  type BrowserPreviewJobData,
  type BrowserPreviewOutput,
} from "../src/lib/link-preview/browser-job";
import { fetchPageWithBrowser } from "../src/lib/link-preview/browser-fetch";
import { LinkPreviewError } from "../src/lib/link-preview/errors";
import {
  isShopNameOnly,
  parseLinkPreview,
} from "../src/lib/link-preview/parse";

/** Pages open at the same time. Each one costs tens of MB of memory. */
const CONCURRENCY = 2;
/** The same link asked again within this time is answered from memory. */
const CACHE_MS = 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;

const cache = new Map<
  string,
  { output: BrowserPreviewOutput; until: number }
>();

let browserPromise: Promise<Browser> | undefined;

/** One browser for all jobs; relaunched if it crashes. */
function getBrowser(): Promise<Browser> {
  browserPromise ??= chromium.launch({ headless: true }).then((browser) => {
    browser.on("disconnected", () => {
      browserPromise = undefined;
    });
    return browser;
  });
  return browserPromise;
}

async function runBrowserPreview(url: string): Promise<BrowserPreviewOutput> {
  const cached = cache.get(url);
  if (cached && cached.until > Date.now()) return cached.output;

  const output = await previewWithBrowser(url);
  // Cache successes only: a failure might be a one-off.
  if (output.ok) {
    if (cache.size >= CACHE_MAX_ENTRIES) {
      cache.delete(cache.keys().next().value!); // oldest entry
    }
    cache.set(url, { output, until: Date.now() + CACHE_MS });
  }
  return output;
}

async function previewWithBrowser(url: string): Promise<BrowserPreviewOutput> {
  try {
    const { html, finalUrl } = await fetchPageWithBrowser(
      await getBrowser(),
      url,
    );
    const preview = parseLinkPreview(html, finalUrl);
    if (preview.title && isShopNameOnly(preview.title, finalUrl)) {
      return { ok: false, reason: "captcha" };
    }
    if (!preview.imageUrl && preview.price === null) {
      return { ok: false, reason: "nothing found" };
    }
    return { ok: true, preview };
  } catch (error) {
    if (error instanceof LinkPreviewError) {
      return { ok: false, reason: error.message };
    }
    throw error; // unexpected: let pg-boss retry the job
  }
}

async function main() {
  const boss = new PgBoss(process.env.DATABASE_URL!);
  boss.on("error", (error) => console.error("pg-boss error", error));
  await boss.start();
  await boss.createQueue(BROWSER_PREVIEW_QUEUE, BROWSER_PREVIEW_QUEUE_OPTIONS);
  await getBrowser(); // fail fast if Chromium isn't installed

  await boss.work<BrowserPreviewJobData>(
    BROWSER_PREVIEW_QUEUE,
    {
      batchSize: 1,
      localConcurrency: CONCURRENCY,
      pollingIntervalSeconds: 0.5,
    },
    async ([job]) => {
      const started = Date.now();
      const output = await runBrowserPreview(job.data.url);
      console.log(
        `[preview] ${output.ok ? "ok" : `failed (${output.reason})`} in ${Date.now() - started} ms: ${new URL(job.data.url).hostname}`,
      );
      return output; // stored as the job's output
    },
  );
  console.log(`Link preview worker is running (concurrency ${CONCURRENCY}).`);

  const shutdown = async () => {
    console.log("Stopping link preview worker…");
    await boss.stop({ graceful: true, timeout: 20_000 });
    await (await browserPromise)?.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
