import type { LinkPreview } from "./parse";

/**
 * Contract between the web app (which enqueues jobs) and the headless-browser
 * worker (which runs them). Both sides import this file, so it must stay free
 * of Next.js-only and Playwright imports.
 */
export const BROWSER_PREVIEW_QUEUE = "link-preview-browser";

export type BrowserPreviewJobData = {
  /** Who asked: only this user may read the result. */
  userId: string;
  url: string;
};

export type BrowserPreviewOutput =
  { ok: true; preview: LinkPreview } | { ok: false; reason: string };

/** Off unless explicitly enabled: the worker is a separate process. */
export function isBrowserPreviewEnabled(): boolean {
  return process.env.BROWSER_PREVIEW_ENABLED === "true";
}

/** Queue settings shared by both sides (createQueue must agree). */
export const BROWSER_PREVIEW_QUEUE_OPTIONS = {
  // A stuck browser page must not hold a job forever.
  expireInSeconds: 60,
  // One retry: a timeout is often a one-off, a captcha is not worth more.
  retryLimit: 1,
  retryDelay: 2,
  // Nobody waits for a preview longer than a minute: drop stale jobs.
  retentionSeconds: 120,
  // Keep finished jobs (and their output) for an hour, then clean up.
  deleteAfterSeconds: 60 * 60,
};
