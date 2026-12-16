"use client";

import { useId, useState, useTransition } from "react";
import { inputClass } from "@/components/ui/form";
import { setSantaWishlist } from "@/lib/actions/santa";

/** Lets a participant choose which of their lists their Santa will see. */
export function WishlistPicker({
  gameId,
  lists,
  selectedId,
}: {
  gameId: string;
  lists: { id: string; title: string }[];
  selectedId: string | null;
}) {
  const id = useId();
  const [value, setValue] = useState(selectedId ?? "");
  const [status, setStatus] = useState<{ error?: boolean; text: string }>();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-stone-800">
        Your wishlist for this game
      </label>
      <select
        id={id}
        value={value}
        disabled={isPending}
        aria-describedby={`${id}-status`}
        className={`${inputClass} sm:max-w-sm`}
        onChange={(event) => {
          const next = event.target.value;
          const previous = value;
          setValue(next);
          setStatus(undefined);
          startTransition(async () => {
            const result = await setSantaWishlist(gameId, next);
            if (result.ok) {
              setStatus({ text: "Saved." });
            } else {
              setValue(previous);
              setStatus({ error: true, text: result.message });
            }
          });
        }}
      >
        <option value="">No wishlist</option>
        {lists.map((list) => (
          <option key={list.id} value={list.id}>
            {list.title}
          </option>
        ))}
      </select>
      <p
        id={`${id}-status`}
        role="status"
        className={`text-sm ${status?.error ? "text-rose-700" : "text-stone-500"}`}
      >
        {status?.text ??
          (lists.length === 0
            ? "You have no wishlists yet. Create one in My lists."
            : "Your Secret Santa will see it and can secretly reserve a gift.")}
      </p>
    </div>
  );
}
