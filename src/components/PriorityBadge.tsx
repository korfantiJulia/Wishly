import type { Priority } from "@/types";

const styles: Record<Priority, { label: string; className: string }> = {
  HIGH: { label: "Really want", className: "bg-rose-100 text-rose-700" },
  MEDIUM: { label: "Would like", className: "bg-amber-100 text-amber-800" },
  LOW: { label: "Nice to have", className: "bg-stone-100 text-stone-600" },
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { label, className } = styles[priority];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}
