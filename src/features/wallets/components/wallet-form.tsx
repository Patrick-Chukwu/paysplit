"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import type { BaseSyntheticEvent, ReactNode } from "react";
import { Controller, useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { PendingButton } from "@/components/ui/pending-button";
import { QueryState } from "@/components/ui/query-state";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories } from "@/features/categories/hooks";
import type { Category } from "@/features/categories/schemas";
import { useFormErrors } from "@/lib/use-form-errors";
import { useAccentColors } from "../hooks";
import { toWalletFormError } from "../errors";
import { walletFormSchema, type AccentColor, type Wallet, type WalletFormInput, type WalletFormOutput } from "../schemas";

/** Which button submitted the form. */
export type WalletFormIntent = "save" | "save-and-rule";

type WalletFormProps = {
  /** The wallet being edited; omit to create one. */
  wallet?: Wallet;
  onSubmit: (values: WalletFormOutput) => Promise<Wallet>;
  onSaved: (wallet: Wallet, intent: WalletFormIntent) => void;
};

function koboToNairaText(kobo: number): string {
  const naira = Math.floor(kobo / 100);
  const remainder = kobo % 100;
  return remainder === 0 ? String(naira) : `${naira}.${String(remainder).padStart(2, "0")}`;
}

/** The form's starting values: the wallet being edited, or empty with the first accent colour. */
export function walletFormDefaults(wallet: Wallet | undefined, colours: readonly AccentColor[]): WalletFormInput {
  return {
    name: wallet?.name ?? "",
    categoryId: wallet?.category.id ?? "",
    accentColor: wallet?.accentColor ?? colours[0]?.key ?? "",
    noTarget: wallet ? wallet.targetAmount === null : false,
    targetAmount: wallet?.targetAmount ? koboToNairaText(wallet.targetAmount) : "",
  };
}

const selectTriggerClass = "w-full rounded-control bg-card px-4 text-base shadow-xs";

/**
 * Name, category and budget target: the fields shared by the wallet page's
 * form and the setup checklist. Ticking "No Targeted Amount" clears the
 * target and disables it.
 */
export function WalletBasicsFields({
  form,
  categories,
  accentColor,
}: {
  form: UseFormReturn<WalletFormInput, unknown, WalletFormOutput>;
  categories: readonly Category[];
  /** Placed beside the target on wide screens, as the setup checklist frame does; the wallet page shows its colours below instead. */
  accentColor?: ReactNode;
}) {
  const noTarget = useWatch({ control: form.control, name: "noTarget" });
  const { errors } = form.formState;
  const noTargetField = form.register("noTarget");
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="wallet-name" label={<>Wallet Name <span aria-hidden="true">*</span></>} error={errors.name?.message}>
          {(controlProps) => <Input {...controlProps} placeholder="e.g Children school fees" maxLength={60} {...form.register("name")} />}
        </FormField>
        <FormField id="wallet-category" label="Select Category" error={errors.categoryId?.message}>
          {(controlProps) => (
            <Controller
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange} name={field.name}>
                  <SelectTrigger {...controlProps} ref={field.ref} onBlur={field.onBlur} size="control" className={selectTriggerClass}>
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
      <div className={accentColor ? "grid items-start gap-5 sm:grid-cols-2" : "contents"}>
        <div className="flex flex-col gap-2">
          <FormField id="wallet-target" label="Budget Target Amount (₦)" error={errors.targetAmount?.message}>
            {(controlProps) => (
              <MoneyInput {...controlProps} placeholder="e.g 1,500,000" disabled={noTarget} {...form.register("targetAmount")} />
            )}
          </FormField>
          <label htmlFor="wallet-no-target" className="flex min-h-6 items-center gap-2 text-sm font-medium text-label">
            <input
              id="wallet-no-target"
              type="checkbox"
              className="size-4 accent-primary"
              {...noTargetField}
              onChange={(event) => {
                void noTargetField.onChange(event);
                if (event.target.checked) {
                  form.setValue("targetAmount", "");
                  form.clearErrors("targetAmount");
                }
              }}
            />
            No Targeted Amount
          </label>
        </div>
        {accentColor}
      </div>
    </>
  );
}

function Fields({
  categories,
  colours,
  wallet,
  onSubmit,
  onSaved,
}: WalletFormProps & { categories: Category[]; colours: AccentColor[] }) {
  const form = useForm<WalletFormInput, unknown, WalletFormOutput>({
    resolver: zodResolver(walletFormSchema),
    defaultValues: walletFormDefaults(wallet, colours),
  });
  const toMessage = (error: unknown) => toWalletFormError(error, "save");
  const { formError, alertRef, showError, clearFormError } = useFormErrors(form, toMessage);
  const mutation = useMutation({ mutationFn: onSubmit });
  const { errors } = form.formState;

  const submit = form.handleSubmit(async (values, event?: BaseSyntheticEvent) => {
    clearFormError();
    const submitter = (event?.nativeEvent as SubmitEvent | undefined)?.submitter;
    const intent: WalletFormIntent = submitter?.getAttribute("value") === "save-and-rule" ? "save-and-rule" : "save";
    try {
      onSaved(await mutation.mutateAsync(values), intent);
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <WalletBasicsFields form={form} categories={categories} />

      <fieldset className="flex flex-col gap-3" aria-describedby={errors.accentColor ? "wallet-accent-error" : undefined}>
        <legend className="mb-3 text-sm font-medium text-label">Accent Color</legend>
        <Controller
          control={form.control}
          name="accentColor"
          render={({ field }) => (
            <RadioGroup value={field.value} onValueChange={field.onChange} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {colours.map((colour, index) => (
                <label
                  key={colour.key}
                  htmlFor={`wallet-accent-${colour.key}`}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-input bg-card px-3 has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:font-medium"
                >
                  <RadioGroupItem id={`wallet-accent-${colour.key}`} value={colour.key} ref={index === 0 ? field.ref : undefined} />
                  <span aria-hidden="true" className="size-5 shrink-0 rounded-full" style={{ backgroundColor: colour.hex }} />
                  <span className="text-sm capitalize text-foreground">{colour.key}</span>
                </label>
              ))}
            </RadioGroup>
          )}
        />
        {errors.accentColor ? (
          <p id="wallet-accent-error" className="text-sm text-destructive">
            {errors.accentColor.message}
          </p>
        ) : null}
      </fieldset>

      {wallet ? (
        <PendingButton type="submit" value="save" size="lg" className="mt-2 w-full" pending={mutation.isPending} pendingLabel="Saving…">
          Save changes
        </PendingButton>
      ) : (
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <PendingButton type="submit" value="save" variant="outline" size="lg" pending={mutation.isPending} pendingLabel="Saving…">
            Save
          </PendingButton>
          <PendingButton type="submit" value="save-and-rule" size="lg" pending={mutation.isPending} pendingLabel="Saving…">
            Create Rule
          </PendingButton>
        </div>
      )}
    </form>
  );
}

/** The wallet create and edit form, with categories and accent colours loaded from the API. */
export function WalletForm(props: WalletFormProps) {
  const categories = useCategories();
  const colours = useAccentColors();
  const both = {
    data: categories.data && colours.data ? { categories: categories.data, colours: colours.data } : undefined,
    isPending: categories.isPending || colours.isPending,
    isError: categories.isError || colours.isError,
    refetch: () => Promise.all([categories.refetch(), colours.refetch()]),
  };
  return (
    <QueryState
      query={both}
      loading={
        <div className="flex flex-col gap-5">
          <Skeleton className="h-[4.75rem] w-full" />
          <Skeleton className="h-[4.75rem] w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      }
      errorMessage="We could not load the wallet options."
    >
      {(data) => <Fields {...props} categories={data.categories} colours={data.colours} />}
    </QueryState>
  );
}
