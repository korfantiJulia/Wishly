"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import {
  Button,
  Field,
  FormError,
  errorProps,
  inputClass,
} from "@/components/ui/form";
import { createItem, updateItem } from "@/lib/actions/items";
import {
  type ActionResult,
  CURRENCIES,
  type WishItemData,
  type WishItemFormValues,
  wishItemSchema,
} from "@/lib/schemas";
import { type ImportOptions, LinkImporter, type Preview } from "./LinkImporter";

type Props =
  | {
      mode: "create";
      listId: string;
      /** Details already read from a shop page (the bookmarklet). */
      initialPreview?: Preview;
      defaultValues?: undefined;
      itemId?: undefined;
    }
  | {
      mode: "edit";
      itemId: string;
      defaultValues: WishItemFormValues;
      listId?: undefined;
      initialPreview?: undefined;
    };

export const emptyItemValues: WishItemFormValues = {
  title: "",
  url: "",
  imageUrl: "",
  price: "",
  currency: "UAH",
  priority: "MEDIUM",
  note: "",
};

function valuesFromPreview(preview: Preview): WishItemFormValues {
  const currency = CURRENCIES.find((c) => c === preview.currency);
  return {
    ...emptyItemValues,
    url: preview.url,
    title: preview.title ?? "",
    imageUrl: preview.imageUrl ?? "",
    // A price in a currency we don't support would be shown with the wrong
    // one, so it's left for the user to fill in.
    price:
      preview.price === null || (preview.currency && !currency)
        ? ""
        : String(preview.price),
    currency: currency ?? emptyItemValues.currency,
  };
}

const priorityOptions = [
  { value: "HIGH", label: "Really want" },
  { value: "MEDIUM", label: "Would like" },
  { value: "LOW", label: "Nice to have" },
] as const;

export function ItemForm(props: Props) {
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string>();
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    setError,
    formState: { errors },
  } = useForm<WishItemFormValues, unknown, WishItemData>({
    resolver: zodResolver(wishItemSchema),
    defaultValues:
      props.defaultValues ??
      (props.initialPreview
        ? valuesFromPreview(props.initialPreview)
        : emptyItemValues),
  });

  // Values the link importer put into the form. A later background result
  // may replace them, but never something the user typed.
  const autoFilled = useRef<Partial<WishItemFormValues>>({});

  function applyPreview(
    preview: Preview,
    { keepUserEdits }: ImportOptions = {},
  ) {
    const options = { shouldDirty: true, shouldValidate: true } as const;
    const fill = (
      name: "url" | "title" | "imageUrl" | "price",
      value: string,
    ) => {
      const current = getValues(name);
      const untouched = !current || current === autoFilled.current[name];
      if (keepUserEdits && !untouched) return false;
      setValue(name, value, options);
      autoFilled.current[name] = value;
      return true;
    };

    fill("url", preview.url);
    if (preview.title) fill("title", preview.title);
    if (preview.imageUrl) fill("imageUrl", preview.imageUrl);
    const priceFilled =
      preview.price !== null && fill("price", String(preview.price));
    const currency = CURRENCIES.find((c) => c === preview.currency);
    // The currency belongs to the price: keep the user's pair together.
    if (currency && (priceFilled || !keepUserEdits)) {
      setValue("currency", currency, options);
    }
  }

  const onSubmit = handleSubmit(() => {
    const raw = getValues();
    setServerError(undefined);
    startTransition(async () => {
      const result: ActionResult =
        props.mode === "create"
          ? await createItem(props.listId, raw)
          : await updateItem(props.itemId, raw);
      if (!result.ok) {
        setServerError(result.message);
        for (const [field, messages] of Object.entries(
          result.fieldErrors ?? {},
        )) {
          setError(field as keyof WishItemFormValues, {
            message: messages[0],
          });
        }
      }
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormError message={serverError} />

      {props.mode === "create" && !props.initialPreview && (
        <LinkImporter onImport={applyPreview} />
      )}

      <Field label="Gift" htmlFor="title" error={errors.title?.message}>
        <input
          {...register("title")}
          {...errorProps("title", errors.title?.message)}
          className={inputClass}
          placeholder="e.g. Film camera"
        />
      </Field>

      <Field
        label="Link to the shop"
        htmlFor="url"
        error={errors.url?.message}
        hint="Optional."
      >
        <input
          type="url"
          inputMode="url"
          {...register("url")}
          {...errorProps("url", errors.url?.message)}
          className={inputClass}
          placeholder="https://…"
        />
      </Field>

      <Field
        label="Image URL"
        htmlFor="imageUrl"
        error={errors.imageUrl?.message}
        hint="Optional."
      >
        <input
          type="url"
          inputMode="url"
          {...register("imageUrl")}
          {...errorProps("imageUrl", errors.imageUrl?.message)}
          className={inputClass}
          placeholder="https://…/photo.jpg"
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
        <Field label="Price" htmlFor="price" error={errors.price?.message}>
          <input
            inputMode="decimal"
            {...register("price")}
            {...errorProps("price", errors.price?.message)}
            className={inputClass}
            placeholder="1200"
          />
        </Field>
        <Field label="Currency" htmlFor="currency">
          <select
            id="currency"
            {...register("currency")}
            className={`${inputClass} sm:w-32`}
          >
            {CURRENCIES.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium text-sand-800">
          How much do you want it?
        </legend>
        <div className="flex flex-wrap gap-2">
          {priorityOptions.map((option) => (
            <label
              key={option.value}
              className="cursor-pointer rounded-full border border-sand-300 bg-white px-4 py-1.5 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-300"
            >
              <input
                type="radio"
                value={option.value}
                {...register("priority")}
                className="sr-only"
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <Field
        label="Note for friends"
        htmlFor="note"
        error={errors.note?.message}
        hint="Optional. Size, colour, model…"
      >
        <textarea
          {...register("note")}
          {...errorProps("note", errors.note?.message)}
          className={inputClass}
          rows={3}
        />
      </Field>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending
            ? "Saving…"
            : props.mode === "create"
              ? "Add gift"
              : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
