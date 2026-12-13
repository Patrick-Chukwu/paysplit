"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { CircleCheckIcon, Loader2Icon } from "lucide-react";
import { useMemo, type BaseSyntheticEvent } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Combobox } from "@/components/ui/combobox";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PendingButton } from "@/components/ui/pending-button";
import { QueryState } from "@/components/ui/query-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories } from "@/features/categories/hooks";
import type { Category } from "@/features/categories/schemas";
import { useFormErrors } from "@/lib/use-form-errors";
import { createBeneficiary } from "../api";
import { resolveErrorMessage, toBeneficiaryFormError } from "../errors";
import { useBanks, useResolvedAccount } from "../hooks";
import { beneficiaryFormSchema, type Bank, type BeneficiaryFormValues } from "../schemas";

export type BeneficiaryFormIntent = "save" | "save-and-rule";

type BeneficiaryFormProps = {
  onSaved: (beneficiary: SavedBeneficiary, intent: BeneficiaryFormIntent) => void;
};

const STATUS_ID = "beneficiary-account-status";

/** The resolved account name, or progress or an error, announced as it changes. */
function AccountLookupStatus({ lookup }: { lookup: ReturnType<typeof useResolvedAccount> }) {
  let content = null;
  if (lookup.fetchStatus === "fetching") {
    content = (
      <span className="flex items-center gap-2 text-muted-foreground">
        <Loader2Icon aria-hidden="true" className="size-4 animate-spin" />
        Checking the account…
      </span>
    );
  } else if (lookup.isError) {
    content = <span className="text-destructive">{resolveErrorMessage(lookup.error)}</span>;
  } else if (lookup.data) {
    content = (
      <span className="flex items-center gap-2 font-medium text-green-700">
        <CircleCheckIcon aria-hidden="true" className="size-4" />
        <span>
          <span className="sr-only">Account name: </span>
          {lookup.data.accountName}
        </span>
      </span>
    );
  }
  // The live region announces changes; the inner span is what the account field points to for its description.
  return (
    <p role="status" aria-live="polite" className="min-h-5 text-sm">
      <span id={STATUS_ID}>{content}</span>
    </p>
  );
}

export type SavedBeneficiary = { id: string; accountName: string };

/**
 * The add-beneficiary form state: validation, the live account-name lookup
 * and the create request. `submit` only saves once the looked-up name is on
 * screen for the user to check.
 */
export function useBeneficiaryForm() {
  const form = useForm<BeneficiaryFormValues>({
    resolver: zodResolver(beneficiaryFormSchema),
    defaultValues: { bankCode: "", accountNumber: "", categoryId: "", narration: "" },
  });
  const errors = useFormErrors(form, toBeneficiaryFormError);
  const mutation = useMutation({ mutationFn: createBeneficiary });
  const bankCode = useWatch({ control: form.control, name: "bankCode" });
  const accountNumber = useWatch({ control: form.control, name: "accountNumber" }).trim();
  const lookup = useResolvedAccount(bankCode, accountNumber);
  // Saving is only offered once the account name is on screen for the user to check.
  const confirmed = lookup.isSuccess && lookup.data.accountNumber === accountNumber;

  function submit(onSaved: (beneficiary: SavedBeneficiary, event?: BaseSyntheticEvent) => void) {
    return form.handleSubmit(async (values, event?: BaseSyntheticEvent) => {
      errors.clearFormError();
      if (!confirmed) {
        form.setError("accountNumber", { type: "lookup", message: "Wait for the account name to appear, then check it before saving." }, { shouldFocus: true });
        return;
      }
      try {
        const created = await mutation.mutateAsync(values);
        onSaved({ id: created.id, accountName: lookup.data.accountName }, event);
      } catch (error) {
        errors.showError(error);
      }
    });
  }

  return { form, lookup, confirmed, pending: mutation.isPending, submit, ...errors };
}

type BeneficiaryFormState = ReturnType<typeof useBeneficiaryForm>;

/**
 * Bank, account number with its looked-up name, category and note: the fields
 * shared by the beneficiaries page and the setup checklist.
 */
export function BeneficiaryFields({
  state,
  banks,
  categories,
}: {
  state: BeneficiaryFormState;
  banks: readonly Bank[];
  categories: readonly Category[];
}) {
  const { form, lookup, formError, alertRef } = state;
  const bankOptions = useMemo(() => banks.map((bank) => ({ value: bank.code, label: bank.name })), [banks]);
  const { errors } = form.formState;
  const accountDescribedBy = (base?: string) => [base, STATUS_ID].filter(Boolean).join(" ");

  return (
    <>
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <FormField id="beneficiary-bank" label={<>Bank Name <span aria-hidden="true">*</span></>} error={errors.bankCode?.message}>
        {(controlProps) => (
          <Controller
            control={form.control}
            name="bankCode"
            render={({ field }) => (
              <Combobox
                {...controlProps}
                ref={field.ref}
                options={bankOptions}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="e.g Access bank"
              />
            )}
          />
        )}
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <FormField id="beneficiary-account-number" label="Account Number (10 Digits)" error={errors.accountNumber?.message}>
            {(controlProps) => (
              <Input
                {...controlProps}
                aria-describedby={accountDescribedBy(controlProps["aria-describedby"])}
                inputMode="numeric"
                autoComplete="off"
                maxLength={10}
                placeholder="e.g 1234567898"
                {...form.register("accountNumber")}
              />
            )}
          </FormField>
          <AccountLookupStatus lookup={lookup} />
        </div>
        <FormField id="beneficiary-category" label="Select Category" error={errors.categoryId?.message}>
          {(controlProps) => (
            <Controller
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange} name={field.name}>
                  <SelectTrigger {...controlProps} ref={field.ref} onBlur={field.onBlur} size="control" className="w-full rounded-control bg-card px-4 text-base shadow-xs">
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </FormField>
      </div>
      <FormField id="beneficiary-narration" label="Payment Narration / Reference Note (optional)" error={errors.narration?.message}>
        {(controlProps) => <Input {...controlProps} maxLength={100} placeholder="e.g. payment for rent" {...form.register("narration")} />}
      </FormField>
    </>
  );
}

function Fields({ banks, categories, onSaved }: BeneficiaryFormProps & { banks: Bank[]; categories: Category[] }) {
  const state = useBeneficiaryForm();
  const submit = state.submit((beneficiary, event) => {
    const submitter = (event?.nativeEvent as SubmitEvent | undefined)?.submitter;
    onSaved(beneficiary, submitter?.getAttribute("value") === "save-and-rule" ? "save-and-rule" : "save");
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <BeneficiaryFields state={state} banks={banks} categories={categories} />
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <PendingButton type="submit" value="save" variant="outline" size="lg" pending={state.pending} pendingLabel="Saving…" disabled={!state.confirmed}>
          Save beneficiary
        </PendingButton>
        <PendingButton type="submit" value="save-and-rule" size="lg" pending={state.pending} pendingLabel="Saving…" disabled={!state.confirmed}>
          Save and create split rule
        </PendingButton>
      </div>
    </form>
  );
}

/** The add-beneficiary form, with banks and categories loaded from the API. */
export function BeneficiaryForm(props: BeneficiaryFormProps) {
  const banks = useBanks();
  const categories = useCategories();
  const both = {
    data: banks.data && categories.data ? { banks: banks.data, categories: categories.data } : undefined,
    isPending: banks.isPending || categories.isPending,
    isError: banks.isError || categories.isError,
    refetch: () => Promise.all([banks.refetch(), categories.refetch()]),
  };
  return (
    <QueryState
      query={both}
      loading={
        <div className="flex flex-col gap-5">
          <Skeleton className="h-[4.75rem] w-full" />
          <Skeleton className="h-[4.75rem] w-full" />
          <Skeleton className="h-[4.75rem] w-full" />
        </div>
      }
      errorMessage="We could not load the list of banks."
    >
      {(data) => <Fields {...props} banks={data.banks} categories={data.categories} />}
    </QueryState>
  );
}
