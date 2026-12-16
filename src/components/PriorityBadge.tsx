import type { Priority } from "@/types";

const styles: Record<Priority, { label: string; className: string }> = {
  HIGH: { label: "Really want", className: "bg-coral-50 text-coral-700" },
  MEDIUM: { label: "Would like", className: "bg-amber-100 text-amber-900" },
  LOW: { label: "Nice to have", className: "bg-sand-100 text-sand-600" },
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { label, className } = styles[priority];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}
    >
      {label}
    </span>
  );
}
