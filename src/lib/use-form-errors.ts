"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

/** A message for one field, or for the whole form when `field` is undefined. */
export type FormErrorMessage = { field?: string; message: string };

/**
 * Shows a failed request on its form: on the matching field when the error
 * belongs to one, otherwise as a form-level alert. Either way focus moves to
 * the error, so keyboard and screen reader users land on it. `toMessage`
 * decides the wording; it must never pass server text through.
 */
export function useFormErrors<TValues extends FieldValues, TTransformed = TValues>(
  form: UseFormReturn<TValues, unknown, TTransformed>,
  toMessage: (error: unknown) => FormErrorMessage,
) {
  // A new object each time, so the same message after a second failed submit still moves focus.
  const [formError, setFormError] = useState<{ message: string } | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (formError) {
      alertRef.current?.focus();
    }
  }, [formError]);

  const showError = useCallback(
    (error: unknown) => {
      const { field, message } = toMessage(error);
      if (field && field in form.getValues()) {
        setFormError(null);
        form.setError(field as Path<TValues>, { type: "server", message }, { shouldFocus: true });
      } else {
        setFormError({ message });
      }
    },
    [form, toMessage],
  );

  const clearFormError = useCallback(() => setFormError(null), []);

  return { formError: formError?.message ?? null, alertRef, showError, clearFormError };
}
