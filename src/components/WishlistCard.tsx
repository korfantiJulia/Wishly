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
      className="group flex h-full hover-lift flex-col gap-2 rounded-[28px] border border-transparent bg-white p-6 shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
    >
      <h2 className="line-clamp-2 text-xl font-bold tracking-tight text-sand-900 transition-colors group-hover:text-brand-700">
        {title}
      </h2>
      {description && (
        <p className="line-clamp-2 text-sm text-sand-600">{description}</p>
      )}
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2 text-sm text-sand-500">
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
