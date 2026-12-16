import type { LucideIcon } from "lucide-react";

/** A soft evergreen tile with an icon: used for empty states and feature cards. */
export function IconTile({
  icon: Icon,
  size = "md",
}: {
  icon: LucideIcon;
  size?: "md" | "lg";
}) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-[18px] bg-brand-50 text-brand-700 ${
        size === "lg" ? "size-14" : "size-11"
      }`}
    >
      <Icon
        className={size === "lg" ? "size-7" : "size-5"}
        strokeWidth={1.75}
      />
    </span>
  );
}
