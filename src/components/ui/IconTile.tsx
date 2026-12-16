import type { LucideIcon } from "lucide-react";

/** A soft rose tile with an icon: used for empty states and feature cards. */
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
      className={`flex shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-700 ${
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
