"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import {
  Button,
  Field,
  FormError,
  errorProps,
  inputClass,
} from "@/components/ui/form";
import { createWishlist, updateWishlist } from "@/lib/actions/wishlists";
import {
  type ActionResult,
  type WishlistData,
  type WishlistFormValues,
  wishlistSchema,
} from "@/lib/schemas";

type Props =
  | { mode: "create"; defaultValues?: undefined; listId?: undefined }
  | { mode: "edit"; defaultValues: WishlistFormValues; listId: string };

const emptyValues: WishlistFormValues = {
  title: "",
  description: "",
  eventDate: "",
};

export function WishlistForm({ mode, defaultValues, listId }: Props) {
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string>();
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors },
  } = useForm<WishlistFormValues, unknown, WishlistData>({
    resolver: zodResolver(wishlistSchema),
    defaultValues: defaultValues ?? emptyValues,
  });

  // The client already validated, but we send the raw form values
  // (strings): the server parses them again with the same schema.
  const onSubmit = handleSubmit(() => {
    const raw = getValues();
    setServerError(undefined);
    startTransition(async () => {
      const result: ActionResult =
        mode === "create"
          ? await createWishlist(raw)
          : await updateWishlist(listId, raw);
      // On success the action redirects, so we only get here on failure.
      if (!result.ok) {
        setServerError(result.message);
        for (const [field, messages] of Object.entries(
          result.fieldErrors ?? {},
        )) {
          setError(field as keyof WishlistFormValues, {
            message: messages[0],
          });
        }
      }
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormError message={serverError} />

      <Field label="Title" htmlFor="title" error={errors.title?.message}>
        <input
          {...register("title")}
          {...errorProps("title", errors.title?.message)}
          className={inputClass}
          placeholder="Birthday, Housewarming…"
          autoFocus
        />
      </Field>

      <Field
        label="Description"
        htmlFor="description"
        error={errors.description?.message}
        hint="Optional. A few words for your friends."
      >
        <textarea
          {...register("description")}
          {...errorProps("description", errors.description?.message)}
          className={inputClass}
          rows={3}
        />
      </Field>

      <Field
        label="Event date"
        htmlFor="eventDate"
        error={errors.eventDate?.message}
        hint="Optional."
      >
        <input
          type="date"
          {...register("eventDate")}
          {...errorProps("eventDate", errors.eventDate?.message)}
          className={`${inputClass} sm:w-56`}
        />
      </Field>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending
            ? "Saving…"
            : mode === "create"
              ? "Create list"
              : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
