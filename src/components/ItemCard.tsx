import { Gift } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { formatPrice } from "@/lib/format";
import type { WishItem } from "@/types";
import { PriorityBadge } from "./PriorityBadge";

type Props = {
  item: Pick<
    WishItem,
    "title" | "url" | "imageUrl" | "price" | "currency" | "priority" | "note"
  >;
  /** Extra controls rendered at the bottom of the card (edit, reserve...). */
  actions?: ReactNode;
};

export function ItemCard({ item, actions }: Props) {
  const price = formatPrice(item.price, item.currency);

  return (
    // h-full + the grid's auto-rows-fr give every card in a list the same size.
    // The transparent border keeps an edge in Windows high-contrast mode,
    // where box-shadows are not drawn.
    <article className="flex h-full hover-lift flex-col rounded-card border border-transparent bg-white p-3 shadow-card">
      <div className="relative aspect-[4/3] overflow-hidden rounded-inner bg-sand-100">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            // A faint inner outline keeps light product photos from bleeding
            // into the white card.
            className="rounded-inner object-cover outline-1 -outline-offset-1 outline-black/10"
            // Images come from arbitrary shops, so we don't route them through
            // the optimizer (it would become an open image proxy).
            unoptimized={!isTrustedImageHost(item.imageUrl)}
          />
        ) : (
          <div
            className="flex h-full items-center justify-center text-sand-300"
            aria-hidden
          >
            <Gift className="size-11" strokeWidth={1.25} />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 px-2 pt-4 pb-1">
        <div className="flex items-start justify-between gap-3">
          {/* Long shop titles stop at two lines; the full one is in the tooltip.
              min-h keeps one-line titles as tall, so badges line up. */}
          <h3
            title={item.title}
            className="line-clamp-2 min-h-[2lh] text-lg leading-snug font-bold tracking-tight text-sand-900"
          >
            {item.title}
          </h3>
          {price && (
            <span className="shrink-0 pt-0.5 font-semibold text-sand-900 tabular-nums">
              {price}
            </span>
          )}
        </div>
        <div>
          <PriorityBadge priority={item.priority} />
        </div>
        {item.note && (
          <p title={item.note} className="line-clamp-2 text-sm text-sand-600">
            {item.note}
          </p>
        )}
        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="w-fit text-sm font-medium text-brand-700 underline-offset-2 hover:underline"
          >
            View in shop ↗
          </a>
        )}
        {actions && <div className="mt-auto pt-3">{actions}</div>}
      </div>
    </article>
  );
}

const TRUSTED_IMAGE_HOSTS = new Set(["images.unsplash.com"]);

function isTrustedImageHost(src: string): boolean {
  try {
    return TRUSTED_IMAGE_HOSTS.has(new URL(src).hostname);
  } catch {
    return false;
  }
}
