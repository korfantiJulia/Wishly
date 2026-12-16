import { CalendarDays, Crown, Users, Wallet } from "lucide-react";
import { formatDate, formatPrice, pluralize } from "@/lib/format";

/** Budget, date, organizer and size of a game, as a row of small facts. */
export function SantaDetails({
  budget,
  currency,
  exchangeDate,
  organizerName,
  participantCount,
  className = "",
}: {
  budget: number | null;
  currency: string;
  exchangeDate: Date | null;
  organizerName: string;
  participantCount: number;
  className?: string;
}) {
  const facts = [
    { icon: Crown, text: `Organized by ${organizerName}` },
    { icon: Users, text: pluralize(participantCount, "person", "people") },
    budget !== null && {
      icon: Wallet,
      text: `Budget up to ${formatPrice(budget, currency)}`,
    },
    exchangeDate && {
      icon: CalendarDays,
      text: `Gift exchange on ${formatDate(exchangeDate)}`,
    },
  ].filter((fact) => !!fact);

  return (
    <ul
      className={`flex flex-wrap gap-x-5 gap-y-2 text-sm text-stone-600 ${className}`}
    >
      {facts.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-1.5">
          <Icon aria-hidden className="size-4 text-stone-400" />
          {text}
        </li>
      ))}
    </ul>
  );
}
