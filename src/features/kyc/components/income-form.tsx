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
import { saveIncome } from "../api";
import { useKycFormErrors } from "../hooks";
import { incomeFormSchema } from "../schemas";
import type { Income, IncomeFormInput, IncomeFormOutput } from "../types";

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

type IncomeFormProps = {
  /** The saved income, to edit it; null or undefined starts empty. */
  income?: Income | null;
  /** Prefix for field ids, so two forms on one page never share ids. */
  idPrefix: string;
  submitLabel: ReactNode;
  /** Runs after a successful save, for example to refetch what the save changed. */
  onSaved: () => Promise<unknown>;
  /** Onboarding stretches the button across the form; settings keeps it to its label. */
  fullWidthSubmit?: boolean;
};

/** Employer, monthly salary and payday, saved with PUT /setup/income. Used by onboarding and settings. */
export function IncomeForm({ income, idPrefix, submitLabel, onSaved, fullWidthSubmit = false }: IncomeFormProps) {
  const form = useForm<IncomeFormInput, unknown, IncomeFormOutput>({
    resolver: zodResolver(incomeFormSchema),
    defaultValues: income
      ? { employerName: income.employerName, monthlyAmount: koboToNairaText(income.monthlyAmount), paydayDay: String(income.paydayDay) }
      : { employerName: "", monthlyAmount: "", paydayDay: "" },
  });
  const { formError, alertRef, showError, clearFormError } = useKycFormErrors(form, "income");
  const mutation = useMutation({ mutationFn: saveIncome });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      await mutation.mutateAsync(values);
      await onSaved();
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <FormField id={`${idPrefix}-employer`} label="Employer" error={errors.employerName?.message}>
        {(controlProps) => <Input {...controlProps} autoComplete="organization" placeholder="e.g. Talent Nation" {...form.register("employerName")} />}
      </FormField>
      <FormField id={`${idPrefix}-amount`} label="Monthly salary amount" error={errors.monthlyAmount?.message}>
        {(controlProps) => <MoneyInput {...controlProps} placeholder="850,000" {...form.register("monthlyAmount")} />}
      </FormField>
      <FormField
        id={`${idPrefix}-payday`}
        label="Expected payday of the month"
        error={errors.paydayDay?.message}
        hint={<p className="text-sm text-muted-foreground">If the month is shorter, we use its last day.</p>}
      >
        {(controlProps) => (
          <Controller
            control={form.control}
            name="paydayDay"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} name={field.name}>
                <SelectTrigger {...controlProps} ref={field.ref} onBlur={field.onBlur} className="h-control data-[size=default]:h-control w-full rounded-control bg-card px-4 text-base shadow-xs">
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
      <PendingButton type="submit" size="lg" className={fullWidthSubmit ? "mt-4 w-full" : "mt-2 self-start"}
        pending={mutation.isPending} pendingLabel="Saving…">
        {submitLabel}
      </PendingButton>
    </form>
  );
}
