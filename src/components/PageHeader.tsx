import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  backHref,
  backLabel,
  children,
}: {
  title: string;
  backHref?: string;
  backLabel?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      {backHref && (
        <Link
          href={backHref}
          className="flex w-fit items-center gap-1.5 text-sm font-medium text-sand-500 hover:text-sand-900"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {backLabel ?? "Back"}
        </Link>
      )}
      <h1 className="text-4xl font-extrabold tracking-[-0.03em] text-balance">
        {title}
      </h1>
      {children}
    </div>
  );
}
