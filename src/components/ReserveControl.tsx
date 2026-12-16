"use client";

import { CircleCheck, Gift, Lock } from "lucide-react";

import { useId, useOptimistic, useState, useTransition } from "react";
import { Button, inputClass } from "@/components/ui/form";
import { cancelItemReservation, reserveItem } from "@/lib/actions/reservations";
import type { ReservationView } from "@/lib/reservations/view";

const NAME_KEY = "wishly:guestName";

/**
 * Reserve / cancel buttons for one gift.
 *
 * useOptimistic shows the new state immediately, while the Server Action
 * runs. When the action finishes, the page is re-rendered with real data
 * from the server and the optimistic value is dropped. If the action
 * failed (e.g. someone else was faster), the UI falls back to that truth.
 */
export function ReserveControl({
  itemId,
  itemTitle,
  reservation,
}: {
  itemId: string;
  itemTitle: string;
  reservation: ReservationView;
}) {
  const formId = useId();
  const [optimistic, setOptimistic] = useOptimistic(reservation);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [isAskingName, setIsAskingName] = useState(false);
  const [name, setName] = useState("");

  function openNameForm() {
    setError(undefined);
    setName(localStorage.getItem(NAME_KEY) ?? "");
    setIsAskingName(true);
  }

  function reserve(event: React.FormEvent) {
    event.preventDefault();
    const guestName = name.trim();
    if (!guestName) {
      setError("Tell the others who you are");
      return;
    }
    localStorage.setItem(NAME_KEY, guestName);
    setIsAskingName(false);
    setError(undefined);
    startTransition(async () => {
      setOptimistic({ status: "reserved", byMe: true, guestName });
      const result = await reserveItem(itemId, guestName);
      if (!result.ok) setError(result.message);
    });
  }

  function cancel() {
    setError(undefined);
    startTransition(async () => {
      setOptimistic({ status: "free" });
      const result = await cancelItemReservation(itemId);
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      {optimistic.status === "free" && !isAskingName && (
        <Button
          type="button"
          onClick={openNameForm}
          className="w-full py-3"
          aria-label={`Reserve ${itemTitle}`}
        >
          <Gift aria-hidden className="size-4" />
          I&apos;ll gift this
        </Button>
      )}

      {optimistic.status === "free" && isAskingName && (
        <form onSubmit={reserve} className="flex animate-swap flex-col gap-2">
          <label htmlFor={formId} className="text-sm font-medium">
            Your name
          </label>
          <input
            id={formId}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClass}
            placeholder="So others know it's taken by a friend"
            maxLength={50}
            autoFocus
          />
          <div className="flex gap-2">
            <Button type="submit" className="flex-1">
              Reserve
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsAskingName(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {optimistic.status === "reserved" && optimistic.byMe && (
        <div className="flex animate-swap flex-col gap-2 rounded-inner bg-brand-50 p-3 text-sm text-brand-800">
          <p className="flex items-start gap-2">
            <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              Reserved by you
              {optimistic.guestName ? ` (${optimistic.guestName})` : ""}.{" "}
              <span className="text-brand-700">
                The owner won&apos;t see it.
              </span>
            </span>
          </p>
          <Button
            type="button"
            variant="secondary"
            onClick={cancel}
            disabled={isPending}
          >
            Cancel reservation
          </Button>
        </div>
      )}

      {optimistic.status === "reserved" && !optimistic.byMe && (
        <p className="flex animate-swap items-center justify-center gap-2 rounded-inner bg-sand-100 p-3 text-sm font-medium text-sand-600">
          <Lock aria-hidden className="size-4" />
          Already reserved by someone
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
