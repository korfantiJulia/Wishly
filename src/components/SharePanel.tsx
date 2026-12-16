"use client";

import { Link2 } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/form";

/** A link with a "Copy" button: share links for lists, invites for games. */
export function SharePanel({
  url,
  path,
  heading = "Share with friends",
  label = "Share link",
  children,
}: {
  url: string;
  path?: string;
  heading?: string;
  label?: string;
  /** Explanation under the link; defaults to the wishlist text. */
  children?: ReactNode;
}) {
  const headingId = useId();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked (e.g. insecure context): let the user copy.
      window.prompt("Copy this link:", url);
    }
  }

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-[28px] bg-coral-50 p-5"
    >
      <h2 id={headingId} className="flex items-center gap-2 font-semibold">
        <Link2 aria-hidden className="size-4 text-coral-600" />
        {heading}
      </h2>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          readOnly
          value={url}
          aria-label={label}
          onFocus={(event) => event.currentTarget.select()}
          className="w-full rounded-full border border-transparent bg-white px-4 py-2.5 font-mono text-sm text-sand-700"
        />
        <Button type="button" onClick={copy} className="shrink-0">
          {/* Keyed so the label swaps with a short blur-fade. */}
          <span key={String(copied)} className="animate-swap">
            {copied ? "Copied!" : "Copy link"}
          </span>
        </Button>
      </div>
      {children ?? (
        <p className="text-sm text-sand-600">
          Friends can reserve gifts without an account. You won&apos;t see who
          reserved what.{" "}
          {path && (
            <Link
              href={path}
              className="font-medium text-brand-700 underline underline-offset-2"
            >
              Preview as a guest
            </Link>
          )}
        </p>
      )}
      <p role="status" className="sr-only">
        {copied ? "Link copied to clipboard" : ""}
      </p>
    </section>
  );
}
