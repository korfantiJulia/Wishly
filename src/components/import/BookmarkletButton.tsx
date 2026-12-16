"use client";

import { Heart } from "lucide-react";
import { useEffect, useRef } from "react";
import { buildBookmarklet } from "@/lib/bookmarklet";

/**
 * The draggable "Add to Wishly" link. React refuses javascript: URLs in
 * props (an XSS guard), so the href is set on the DOM node after mount —
 * the code is ours, built from our own origin.
 */
export function BookmarkletButton() {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    ref.current?.setAttribute("href", buildBookmarklet(window.location.origin));
  }, []);

  return (
    <a
      ref={ref}
      onClick={(event) => {
        // Clicking it here does nothing useful: it has to be dragged.
        event.preventDefault();
      }}
      className="inline-flex press cursor-grab items-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-base font-semibold text-sand-50 shadow-card select-none active:cursor-grabbing"
    >
      <Heart aria-hidden className="size-4 fill-current" />
      Add to Wishly
    </a>
  );
}
