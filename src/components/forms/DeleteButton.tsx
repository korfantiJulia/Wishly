"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/form";

/**
 * A tiny form that calls a Server Action. `useFormStatus` reads the pending
 * state of the parent <form>, so the button can show progress without any
 * local state.
 */
export function DeleteButton({
  action,
  label = "Delete",
  confirmText,
}: {
  action: () => Promise<void>;
  label?: string;
  confirmText: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(confirmText)) event.preventDefault();
      }}
    >
      <SubmitButton label={label} />
    </form>
  );
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="danger" disabled={pending}>
      {pending ? "Deleting…" : label}
    </Button>
  );
}
