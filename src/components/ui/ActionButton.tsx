"use client";

import { type ReactNode, useState, useTransition } from "react";
import { Button } from "@/components/ui/form";
import type { ActionResult } from "@/lib/schemas";

/**
 * A button that calls a Server Action and shows its error message, if any.
 * (DeleteButton is the simpler sibling for actions that can't fail.)
 */
export function ActionButton({
  action,
  children,
  pendingLabel,
  variant = "primary",
  confirmText,
  className,
}: {
  action: () => Promise<ActionResult>;
  children: ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary" | "danger";
  confirmText?: string;
  className?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        type="button"
        variant={variant}
        disabled={isPending}
        className={className}
        onClick={() => {
          if (confirmText && !window.confirm(confirmText)) return;
          setError(undefined);
          startTransition(async () => {
            const result = await action();
            if (!result.ok) setError(result.message);
          });
        }}
      >
        {isPending ? pendingLabel : children}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
