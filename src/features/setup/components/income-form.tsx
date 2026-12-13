"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { PendingButton } from "@/components/ui/pending-button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { saveIncome } from "@/features/kyc/api";
import { useKycFormErrors } from "@/features/kyc/hooks";
import { incomeFormSchema } from "@/features/kyc/schemas";
import type { Income, IncomeFormInput, IncomeFormOutput } from "@/features/kyc/types";

const PAYDAYS = Array.from({ length: 31 }, (_, index) => index + 1);

function ordinal(day: number): string {
  const suffix = day % 10 === 1 && day !== 11 ? "st" : day % 10 === 2 && day !== 12 ? "nd" : day % 10 === 3 && day !== 13 ? "rd" : "th";
  return `${day}${suffix}`;
}

/** Kobo as the plain naira text the money input expects, such as "850000" or "1500.50". */
function koboToNairaText(kobo: number): string {
  const naira = Math.trunc(kobo / 100);
  const remainder = kobo % 100;
  return remainder === 0 ? String(naira) : `${naira}.${String(remainder).padStart(2, "0")}`;
}

/**
 * The salary details form state, saved with PUT /setup/income: the saved
 * income to edit, or empty. `onSaved` runs after a successful save.
 */
export function useIncomeForm({ income, onSaved }: { income?: Income | null; onSaved: () => Promise<unknown> }) {
  const form = useForm<IncomeFormInput, unknown, IncomeFormOutput>({
    resolver: zodResolver(incomeFormSchema),
    defaultValues: income
      ? { employerName: income.employerName, monthlyAmount: koboToNairaText(income.monthlyAmount), paydayDay: String(income.paydayDay) }
      : { employerName: "", monthlyAmount: "", paydayDay: "" },
  });
  const errors = useKycFormErrors(form, "income");
  const mutation = useMutation({ mutationFn: saveIncome });

  const onSubmit = form.handleSubmit(async (values) => {
    errors.clearFormError();
    try {
      await mutation.mutateAsync(values);
      await onSaved();
    } catch (error) {
      errors.showError(error);
    }
  });

  return { form, onSubmit, pending: mutation.isPending, ...errors };
}

type IncomeFormState = ReturnType<typeof useIncomeForm>;

/**
 * Employer, monthly salary and payday: the fields shared by Settings and the
 * setup checklist. "columns" puts salary and payday side by side, as the
 * checklist frame does.
 */
export function IncomeFields({ state, idPrefix, layout = "stacked" }: { state: IncomeFormState; idPrefix: string; layout?: "stacked" | "columns" }) {
  const { form, formError, alertRef } = state;
  const { errors } = form.formState;
  return (
    <>
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <FormField id={`${idPrefix}-employer`} label="Employer" error={errors.employerName?.message}>
        {(controlProps) => <Input {...controlProps} autoComplete="organization" placeholder="e.g. Talent Nation" {...form.register("employerName")} />}
      </FormField>
      <div className={layout === "columns" ? "grid gap-5 sm:grid-cols-2" : "flex flex-col gap-6"}>
        <FormField id={`${idPrefix}-amount`} label="Monthly Salary Amount" error={errors.monthlyAmount?.message}>
          {(controlProps) => <MoneyInput {...controlProps} placeholder="850,000" {...form.register("monthlyAmount")} />}
        </FormField>
        <FormField
          id={`${idPrefix}-payday`}
          label="Expected Payday Day of Month"
          error={errors.paydayDay?.message}
          hint={<p className="text-sm text-muted-foreground">If the month is shorter, we use its last day.</p>}
        >
          {(controlProps) => (
            <Controller
              control={form.control}
              name="paydayDay"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange} name={field.name}>
                  <SelectTrigger {...controlProps} ref={field.ref} onBlur={field.onBlur} size="control" className="w-full rounded-control bg-card px-4 text-base shadow-xs">
                    <SelectValue placeholder="Select a day" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {PAYDAYS.map((day) => (
                      <SelectItem key={day} value={String(day)}>
                        {ordinal(day)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </FormField>
      </div>
    </>
  );
}

type IncomeFormProps = {
  /** The saved income, to edit it; null or undefined starts empty. */
  income?: Income | null;
  /** Prefix for field ids, so two forms on one page never share ids. */
  idPrefix: string;
  submitLabel: ReactNode;
  /** Runs after a successful save, for example to refetch what the save changed. */
  onSaved: () => Promise<unknown>;
};

/** The salary details form in Settings, with its own save button. */
export function IncomeForm({ income, idPrefix, submitLabel, onSaved }: IncomeFormProps) {
  const state = useIncomeForm({ income, onSaved });
  return (
    <form noValidate onSubmit={state.onSubmit} className="flex flex-col gap-6">
      <IncomeFields state={state} idPrefix={idPrefix} />
      <PendingButton type="submit" size="lg" className="mt-2 self-start" pending={state.pending} pendingLabel="Saving…">
        {submitLabel}
      </PendingButton>
    </form>
  );
}
