"use client";

import { Wand2 } from "lucide-react";
import Link from "next/link";

import {
  useEffect,
  useEffectEvent,
  useId,
  useState,
  useTransition,
} from "react";
import { Button, inputClass } from "@/components/ui/form";
import {
  type LinkPreviewResult,
  getBrowserPreview,
  getLinkPreview,
} from "@/lib/actions/link-preview";

export type Preview = Extract<LinkPreviewResult, { ok: true }>["preview"];
export type ImportOptions = {
  /** Background results must not overwrite what the user already typed. */
  keepUserEdits?: boolean;
};

const POLL_INTERVAL_MS = 1000;
const POLL_LIMIT_MS = 25_000;

/**
 * "Paste a link → we fill in the form". The page is downloaded and parsed on
 * the server (a browser can't fetch other sites because of CORS).
 */
export function LinkImporter({
  onImport,
}: {
  onImport: (preview: Preview, options?: ImportOptions) => void;
}) {
  const id = useId();
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<
    { type: "error" | "success" | "loading"; message: string } | undefined
  >();
  const [isPending, startTransition] = useTransition();
  // A background browser job (for shops that block quick previews).
  const [job, setJob] = useState<{ id: string; url: string }>();

  const onJobFinished = useEffectEvent(
    (result: Awaited<ReturnType<typeof getBrowserPreview>> | "timeout") => {
      setJob(undefined);
      if (result !== "timeout" && result.status === "done") {
        onImport({ ...result.preview, url: job!.url }, { keepUserEdits: true });
        setStatus({
          type: "success",
          message: "Price and photo loaded. Check the details before saving.",
        });
      } else {
        setStatus({
          type: "error",
          message:
            result !== "timeout" && result.status === "failed"
              ? result.message
              : "Loading the price and photo took too long. Add them yourself.",
        });
      }
    },
  );

  // Polling: simple and good enough for a job that takes a few seconds.
  useEffect(() => {
    if (!job) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const startedAt = Date.now();

    async function poll(jobId: string) {
      const result = await getBrowserPreview(jobId).catch(() => null);
      if (cancelled) return;
      if (result?.status === "done" || result?.status === "failed") {
        return onJobFinished(result);
      }
      if (Date.now() - startedAt > POLL_LIMIT_MS) {
        return onJobFinished("timeout");
      }
      timer = setTimeout(() => poll(jobId), POLL_INTERVAL_MS);
    }
    timer = setTimeout(() => poll(job.id), POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [job]);

  function importLink() {
    if (!url.trim()) return;
    setStatus(undefined);
    setJob(undefined);
    startTransition(async () => {
      const result = await getLinkPreview(url);
      if (result.ok) {
        onImport(result.preview);
        if (result.jobId) setJob({ id: result.jobId, url: result.preview.url });
        setStatus({
          type: result.jobId ? "loading" : "success",
          message:
            result.message ?? "Details filled in. Check them before saving.",
        });
      } else {
        setStatus({ type: "error", message: result.message });
      }
    });
  }

  return (
    <div className="flex flex-col gap-2 rounded-[28px] bg-brand-50 p-5">
      <label
        htmlFor={id}
        className="flex items-center gap-2 text-sm font-medium text-sand-800"
      >
        <Wand2 aria-hidden className="size-4 text-brand-700" />
        Paste a link to fill in the details automatically
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          type="url"
          inputMode="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={(event) => {
            // This input lives inside the gift form: don't submit it on Enter.
            if (event.key === "Enter") {
              event.preventDefault();
              importLink();
            }
          }}
          className={inputClass}
          placeholder="https://shop.example/product/123"
          aria-describedby={status ? `${id}-status` : undefined}
        />
        <Button
          type="button"
          variant="secondary"
          onClick={importLink}
          disabled={isPending || !url.trim()}
          className="shrink-0"
        >
          {isPending ? "Adding…" : "Add"}
        </Button>
      </div>
      <p
        id={`${id}-status`}
        role="status"
        aria-busy={status?.type === "loading"}
        className={`text-sm ${statusColor[status?.type ?? "success"]}`}
      >
        {status?.message}
      </p>
      <p className="text-sm text-sand-600">
        Amazon, Sephora or another shop that blocks links?{" "}
        <Link
          href="/bookmarklet"
          className="font-medium text-brand-700 underline underline-offset-2"
        >
          Use the Add to Wishly button
        </Link>
      </p>
    </div>
  );
}

const statusColor = {
  error: "text-red-700",
  success: "text-emerald-700",
  loading: "text-sand-600",
};
