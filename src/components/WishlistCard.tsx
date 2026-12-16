import { CalendarDays, Gift } from "lucide-react";
import Link from "next/link";
import { formatDate, pluralize } from "@/lib/format";

type Props = {
  href: string;
  title: string;
  description: string | null;
  eventDate: Date | null;
  itemCount: number;
};

export function WishlistCard({
  href,
  title,
  description,
  eventDate,
  itemCount,
}: Props) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-2 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
    >
      <h2 className="text-lg font-semibold text-stone-900 group-hover:text-rose-600">
        {title}
      </h2>
      {description && (
        <p className="line-clamp-2 text-sm text-stone-600">{description}</p>
      )}
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2 text-sm text-stone-500">
        <span className="flex items-center gap-1.5">
          <Gift aria-hidden className="size-4" />
          {pluralize(itemCount, "gift", "gifts")}
        </span>
        {eventDate && (
          <span className="flex items-center gap-1.5">
            <CalendarDays aria-hidden className="size-4" />
            {formatDate(eventDate)}
          </span>
        )}
      </div>
    </Link>
  );
}
