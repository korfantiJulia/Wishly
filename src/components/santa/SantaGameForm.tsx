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
import { createSantaGame } from "@/lib/actions/santa";
import {
  CURRENCIES,
  type SantaGameData,
  type SantaGameFormValues,
  santaGameSchema,
} from "@/lib/schemas";

const emptyValues: SantaGameFormValues = {
  title: "",
  budget: "",
  currency: "UAH",
  exchangeDate: "",
};

export function SantaGameForm() {
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string>();
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors },
  } = useForm<SantaGameFormValues, unknown, SantaGameData>({
    resolver: zodResolver(santaGameSchema),
    defaultValues: emptyValues,
  });

  const onSubmit = handleSubmit(() => {
    const raw = getValues();
    setServerError(undefined);
    startTransition(async () => {
      const result = await createSantaGame(raw);
      // On success the action redirects, so we only get here on failure.
      if (!result.ok) {
        setServerError(result.message);
        for (const [field, messages] of Object.entries(
          result.fieldErrors ?? {},
        )) {
          setError(field as keyof SantaGameFormValues, {
            message: messages[0],
          });
        }
      }
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormError message={serverError} />

      <Field label="Game name" htmlFor="title" error={errors.title?.message}>
        <input
          {...register("title")}
          {...errorProps("title", errors.title?.message)}
          className={inputClass}
          placeholder="Office party, Family New Year…"
          autoFocus
        />
      </Field>

      <div className="flex flex-col gap-5 sm:flex-row">
        <Field
          label="Budget"
          htmlFor="budget"
          error={errors.budget?.message}
          hint="Optional. A gift price limit."
        >
          <input
            {...register("budget")}
            {...errorProps("budget", errors.budget?.message)}
            className={`${inputClass} sm:w-40`}
            inputMode="decimal"
            placeholder="1000"
          />
        </Field>
        <Field label="Currency" htmlFor="currency">
          <select
            {...register("currency")}
            id="currency"
            className={`${inputClass} sm:w-28`}
          >
            {CURRENCIES.map((currency) => (
              <option key={currency}>{currency}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field
        label="Gift exchange date"
        htmlFor="exchangeDate"
        error={errors.exchangeDate?.message}
        hint="Optional."
      >
        <input
          type="date"
          {...register("exchangeDate")}
          {...errorProps("exchangeDate", errors.exchangeDate?.message)}
          className={`${inputClass} sm:w-56`}
        />
      </Field>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Creating…" : "Create game"}
        </Button>
      </div>
    </form>
  );
}
