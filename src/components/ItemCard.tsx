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
    <article className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div className="relative aspect-[4/3] bg-stone-100">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
            // Images come from arbitrary shops, so we don't route them through
            // the optimizer (it would become an open image proxy).
            unoptimized={!isTrustedImageHost(item.imageUrl)}
          />
        ) : (
          <div
            className="flex h-full items-center justify-center text-stone-300"
            aria-hidden
          >
            <Gift className="size-12" strokeWidth={1.25} />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold text-stone-900">{item.title}</h3>
          {price && (
            <span className="shrink-0 font-medium text-stone-700">{price}</span>
          )}
        </div>
        <div>
          <PriorityBadge priority={item.priority} />
        </div>
        {item.note && <p className="text-sm text-stone-600">{item.note}</p>}
        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-rose-600 underline-offset-2 hover:underline"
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
