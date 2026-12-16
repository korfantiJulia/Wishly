import "server-only";
import { PgBoss } from "pg-boss";
import {
  BROWSER_PREVIEW_QUEUE,
  BROWSER_PREVIEW_QUEUE_OPTIONS,
  type BrowserPreviewJobData,
  type BrowserPreviewOutput,
} from "./browser-job";

/** How many unfinished browser jobs one user may have at once. */
const MAX_QUEUED_PER_USER = 3;

/**
 * The web app only *sends* jobs and reads their results; the worker process
 * does the rest. So maintenance and scheduling are off here, and the
 * instance is cached on globalThis to survive dev hot reloads (same trick
 * as the Prisma client).
 */
const globalForBoss = globalThis as unknown as {
  previewBoss?: Promise<PgBoss>;
};

function getBoss(): Promise<PgBoss> {
  globalForBoss.previewBoss ??= (async () => {
    const boss = new PgBoss({
      connectionString: process.env.DATABASE_URL,
      max: 2,
      supervise: false,
      schedule: false,
    });
    boss.on("error", (error) => console.error("pg-boss error", error));
    await boss.start();
    await boss.createQueue(
      BROWSER_PREVIEW_QUEUE,
      BROWSER_PREVIEW_QUEUE_OPTIONS,
    );
    return boss;
  })().catch((error) => {
    globalForBoss.previewBoss = undefined; // retry on the next call
    throw error;
  });
  return globalForBoss.previewBoss;
}

/** Returns the job id, or null when the user already has enough queued. */
export async function enqueueBrowserPreview(
  data: BrowserPreviewJobData,
): Promise<string | null> {
  const boss = await getBoss();
  const queued = await boss.findJobs(BROWSER_PREVIEW_QUEUE, {
    data: { userId: data.userId },
    queued: true,
    limit: MAX_QUEUED_PER_USER,
  });
  if (queued.length >= MAX_QUEUED_PER_USER) return null;
  return boss.send(BROWSER_PREVIEW_QUEUE, data);
}

export type BrowserPreviewStatus =
  | { status: "pending" }
  | { status: "done"; output: BrowserPreviewOutput }
  | { status: "failed" };

export async function readBrowserPreview(
  jobId: string,
  userId: string,
): Promise<BrowserPreviewStatus> {
  const boss = await getBoss();
  const job = await boss.getJobById<BrowserPreviewJobData>(
    BROWSER_PREVIEW_QUEUE,
    jobId,
  );
  // Someone else's job looks exactly like a missing one.
  if (!job || job.data.userId !== userId) return { status: "failed" };

  switch (job.state) {
    case "created":
    case "retry":
    case "active":
      return { status: "pending" };
    case "completed":
      return { status: "done", output: job.output as BrowserPreviewOutput };
    default:
      return { status: "failed" };
  }
}
