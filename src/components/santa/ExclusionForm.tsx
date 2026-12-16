"use client";

import { useState, useTransition } from "react";
import { Button, inputClass } from "@/components/ui/form";
import { addSantaExclusion } from "@/lib/actions/santa";

/** "These two must not draw each other" (e.g. a couple). */
export function ExclusionForm({
  gameId,
  participants,
}: {
  gameId: string;
  participants: { id: string; name: string }[];
}) {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const select = (
    label: string,
    value: string,
    onChange: (value: string) => void,
  ) => (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${inputClass} sm:w-48`}
    >
      <option value="">Choose…</option>
      {participants.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        setError(undefined);
        startTransition(async () => {
          const result = await addSantaExclusion(gameId, first, second);
          if (result.ok) {
            setFirst("");
            setSecond("");
          } else {
            setError(result.message);
          }
        });
      }}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {select("First person", first, setFirst)}
        <span className="text-sm text-stone-500">and</span>
        {select("Second person", second, setSecond)}
        <Button
          type="submit"
          variant="secondary"
          disabled={isPending || !first || !second}
        >
          {isPending ? "Adding…" : "Add exclusion"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
    </form>
  );
}
