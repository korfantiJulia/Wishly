"use client";

import { useId, useState, useTransition } from "react";
import { Button, inputClass } from "@/components/ui/form";
import {
  type LinkPreviewResult,
  getLinkPreview,
} from "@/lib/actions/link-preview";

type Preview = Extract<LinkPreviewResult, { ok: true }>["preview"];

/**
 * "Paste a link → we fill in the form". The page is downloaded and parsed on
 * the server (a browser can't fetch other sites because of CORS).
 */
export function LinkImporter({
  onImport,
}: {
  onImport: (preview: Preview) => void;
}) {
  const id = useId();
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<
    { type: "error" | "success"; message: string } | undefined
  >();
  const [isPending, startTransition] = useTransition();

  function importLink() {
    if (!url.trim()) return;
    setStatus(undefined);
    startTransition(async () => {
      const result = await getLinkPreview(url);
      if (result.ok) {
        onImport(result.preview);
        setStatus({
          type: "success",
          message:
            result.message ?? "Details filled in. Check them before saving.",
        });
      } else {
        setStatus({ type: "error", message: result.message });
      }
    });
  }

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-rose-200 bg-rose-50/60 p-4">
      <label htmlFor={id} className="text-sm font-medium text-stone-800">
        ✨ Paste a link to fill in the details automatically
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
          {isPending ? "Fetching…" : "Fetch details"}
        </Button>
      </div>
      <p
        id={`${id}-status`}
        role="status"
        className={`text-sm ${status?.type === "error" ? "text-rose-700" : "text-emerald-700"}`}
      >
        {status?.message}
      </p>
    </div>
  );
}
