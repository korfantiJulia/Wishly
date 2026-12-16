"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { IconTile } from "@/components/ui/IconTile";

// Error boundaries must be Client Components: they use React state
// to render a fallback and let the user retry.
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  /** Re-fetches and re-renders the failed segment (Next.js 16.5+). */
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <IconTile icon={TriangleAlert} size="lg" />
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-sand-600">
        We couldn&apos;t load this page. Please try again.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-full bg-brand-600 px-5 py-2 font-medium text-white hover:bg-brand-700"
      >
        Try again
      </button>
    </div>
  );
}
