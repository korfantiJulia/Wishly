export function StatusBadge({ drawn }: { drawn: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        drawn ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"
      }`}
    >
      {drawn ? "Names drawn" : "Open"}
    </span>
  );
}
