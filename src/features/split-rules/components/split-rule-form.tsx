"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { UsersIcon, WalletIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Controller, useForm, useWatch, type Control } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { PendingButton } from "@/components/ui/pending-button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatKobo } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useFormErrors } from "@/lib/use-form-errors";
import { checkAllocation, hundredthsToPercent, parseRuleValue, type RuleStatus } from "../allocation";
import { toSplitRuleFormError } from "../errors";
import {
  overageMessage,
  ruleForDestination,
  splitRuleFormSchema,
  toPayload,
  type DestinationOption,
  type ExistingRule,
  type SplitRuleFormValues,
  type SplitRulePayload,
  type ValidatedSplitRule,
} from "../form";

const linkClass = "rounded-sm font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring";

type SplitRuleFormProps = {
  incomeKobo: number;
  rules: readonly ExistingRule[];
  wallets: readonly DestinationOption[];
  beneficiaries: readonly DestinationOption[];
  /** The rule being edited; omit to create one. */
  editing?: ExistingRule & { priority: number };
  /** Preselected from ?walletId= or ?beneficiaryId=. */
  initialDestination?: { type: "wallet" | "beneficiary"; id: string };
  /** Shown instead of "You have no beneficiaries yet" when the beneficiary list is empty for another reason. */
  beneficiaryNotice?: ReactNode;
  onSubmit: (payload: SplitRulePayload) => Promise<unknown>;
  onSaved: (status: RuleStatus) => void;
};

function defaultValues({ editing, initialDestination, rules }: SplitRuleFormProps): SplitRuleFormValues {
  if (editing) {
    return {
      name: editing.name,
      destinationType: editing.destinationType,
      destinationId: editing.destinationId,
      method: editing.method,
      value: editing.method === "percentage" ? String(hundredthsToPercent(editing.amount)) : String(editing.amount / 100),
      priority: String(editing.priority),
    };
  }
  return {
    name: "",
    destinationType: initialDestination?.type ?? "wallet",
    destinationId: initialDestination?.id ?? "",
    method: "percentage",
    value: "",
    // New rules run after the existing ones unless the user says otherwise.
    priority: String(Math.min(100, rules.length + 1)),
  };
}

/** What is left of the salary after this rule, recalculated as the user types, and announced politely. */
function AfterThisRule({
  control,
  incomeKobo,
  rules,
  editingId,
}: {
  control: Control<SplitRuleFormValues, unknown, ValidatedSplitRule>;
  incomeKobo: number;
  rules: readonly ExistingRule[];
  editingId?: string;
}) {
  const method = useWatch({ control, name: "method" });
  const value = useWatch({ control, name: "value" });
  const parsed = parseRuleValue(method, value);
  let text = "";
  let over = false;
  if (parsed.ok) {
    const check = checkAllocation({ method, amount: parsed.amount, status: "active" }, rules, incomeKobo, editingId);
    if (check.ok) {
      text = `This rule takes ${formatKobo(check.ruleAmount)} a month. After this rule, ${formatKobo(check.remaining)} of your ${formatKobo(incomeKobo)} salary remains.`;
    } else {
      over = true;
      text = overageMessage(check.overage, incomeKobo);
    }
  }
  return (
    <p role="status" aria-live="polite" className={cn("min-h-5 text-sm", over ? "font-medium text-foreground" : "text-muted-foreground")}>
      <span id="rule-after-this">{text}</span>
    </p>
  );
}

function Review({
  rule,
  destinationName,
  incomeKobo,
  pending,
  onBack,
  onSave,
}: {
  rule: ValidatedSplitRule;
  destinationName: string;
  incomeKobo: number;
  pending: RuleStatus | null;
  onBack: () => void;
  onSave: (status: RuleStatus) => void;
}) {
  const value = rule.method === "percentage" ? `${hundredthsToPercent(rule.amount)}% of salary` : `${formatKobo(rule.amount)} fixed`;
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The form is replaced by this step, so focus moves to its heading rather than falling back to the page.
  useEffect(() => headingRef.current?.focus(), []);
  return (
    <section aria-labelledby="rule-review-title" className="flex flex-col gap-5">
      <h2 id="rule-review-title" ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-foreground outline-none">
        Review your rule
      </h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 rounded-2xl border border-border p-4 text-sm">
        <dt className="text-muted-foreground">Rule name</dt>
        <dd className="text-right font-medium text-foreground">{rule.name}</dd>
        <dt className="text-muted-foreground">Destination</dt>
        <dd className="text-right text-foreground">
          {destinationName} ({rule.destinationType === "wallet" ? "wallet" : "beneficiary"})
        </dd>
        <dt className="text-muted-foreground">Method</dt>
        <dd className="text-right text-foreground">{value}</dd>
        <dt className="text-muted-foreground">Each month</dt>
        <dd className="text-right font-semibold text-foreground tabular-nums">{formatKobo(rule.ruleAmountKobo)}</dd>
        <dt className="text-muted-foreground">Priority</dt>
        <dd className="text-right text-foreground">{rule.priority} (lower runs first)</dd>
        <dt className="text-muted-foreground">Salary remaining</dt>
        <dd className="text-right text-foreground tabular-nums">
          {formatKobo(rule.remainingKobo)} of {formatKobo(incomeKobo)}
        </dd>
      </dl>
      <div className="grid gap-3 sm:grid-cols-3">
        <Button variant="ghost" size="lg" onClick={onBack} disabled={pending !== null}>
          Back to edit
        </Button>
        <PendingButton variant="outline" size="lg" onClick={() => onSave("paused")} pending={pending === "paused"} disabled={pending !== null} pendingLabel="Saving…">
          Save as paused
        </PendingButton>
        <PendingButton size="lg" onClick={() => onSave("active")} pending={pending === "active"} disabled={pending !== null} pendingLabel="Activating…">
          Activate Split Rule
        </PendingButton>
      </div>
    </section>
  );
}

/**
 * The create and edit form for a split rule, with a live "after this rule"
 * amount and a review step before anything is saved. The rule can be
 * activated or saved as paused from the review.
 */
export function SplitRuleForm(props: SplitRuleFormProps) {
  const { incomeKobo, rules, wallets, beneficiaries, editing, beneficiaryNotice, onSubmit, onSaved } = props;
  const schema = useMemo(() => splitRuleFormSchema({ incomeKobo, rules, editingId: editing?.id }), [incomeKobo, rules, editing?.id]);
  const form = useForm<SplitRuleFormValues, unknown, ValidatedSplitRule>({ resolver: zodResolver(schema), defaultValues: defaultValues(props) });
  const { formError, alertRef, showError, clearFormError } = useFormErrors(form, toSplitRuleFormError);
  const [review, setReview] = useState<ValidatedSplitRule | null>(null);
  const [pendingStatus, setPendingStatus] = useState<RuleStatus | null>(null);
  const mutation = useMutation({ mutationFn: onSubmit });
  const destinationType = useWatch({ control: form.control, name: "destinationType" });
  const destinationId = useWatch({ control: form.control, name: "destinationId" });
  const method = useWatch({ control: form.control, name: "method" });
  const options = destinationType === "wallet" ? wallets : beneficiaries;
  const existing = destinationId ? ruleForDestination(rules, destinationId, editing?.id) : undefined;
  const { errors } = form.formState;

  async function save(status: RuleStatus) {
    if (!review) return;
    clearFormError();
    setPendingStatus(status);
    try {
      await mutation.mutateAsync(toPayload(review, status));
      onSaved(status);
    } catch (error) {
      setReview(null);
      showError(error);
    } finally {
      setPendingStatus(null);
    }
  }

  if (review) {
    const destination = [...wallets, ...beneficiaries].find((option) => option.id === review.destinationId);
    return (
      <Review
        rule={review}
        destinationName={destination?.name ?? "Selected destination"}
        incomeKobo={incomeKobo}
        pending={pendingStatus}
        onBack={() => setReview(null)}
        onSave={save}
      />
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(setReview)} className="flex flex-col gap-5">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <FormField id="rule-name" label={<>Rule Name <span aria-hidden="true">*</span></>} error={errors.name?.message}>
          {(controlProps) => <Input {...controlProps} maxLength={80} placeholder="e.g Emergency Buffer" {...form.register("name")} />}
        </FormField>
        <FormField
          id="rule-priority"
          label="Priority"
          error={errors.priority?.message}
          hint={<p className="text-sm text-muted-foreground">1 to 100. Lower numbers run first.</p>}
        >
          {(controlProps) => <Input {...controlProps} inputMode="numeric" maxLength={3} {...form.register("priority")} />}
        </FormField>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-medium text-label">
          Destination Type <span aria-hidden="true">*</span>
        </legend>
        <Controller
          control={form.control}
          name="destinationType"
          render={({ field }) => (
            <RadioGroup
              value={field.value}
              onValueChange={(value) => {
                field.onChange(value);
                form.setValue("destinationId", "");
              }}
              className="grid gap-3 sm:grid-cols-2"
            >
              {(
                [
                  { value: "wallet", label: "Move to Wallet", description: "Internal budget, savings account.", icon: WalletIcon },
                  { value: "beneficiary", label: "Send to Beneficiary", description: "External bank payout", icon: UsersIcon },
                ] as const
              ).map((option) => (
                <label
                  key={option.value}
                  htmlFor={`rule-destination-${option.value}`}
                  className="flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border border-input bg-card px-4 py-3 has-[[data-state=checked]]:border-foreground"
                >
                  <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <option.icon className="size-5" />
                  </span>
                  <span className="flex flex-1 flex-col">
                    <span className="text-sm font-medium text-foreground">{option.label}</span>
                    <span className="text-sm text-muted-foreground">{option.description}</span>
                  </span>
                  <RadioGroupItem id={`rule-destination-${option.value}`} value={option.value} />
                </label>
              ))}
            </RadioGroup>
          )}
        />
      </fieldset>

      <FormField
        id="rule-destination"
        label={<>{destinationType === "wallet" ? "Select Wallet" : "Select Beneficiary"} <span aria-hidden="true">*</span></>}
        error={errors.destinationId?.message}
        hint={
          existing ? (
            <p className="text-sm text-foreground">
              &ldquo;{existing.name}&rdquo; already sends money here. Each destination can have one rule.{" "}
              <Link href={`/split-rules/${existing.id}/edit`} className={linkClass}>
                Edit {existing.name}
              </Link>
            </p>
          ) : options.length === 0 && destinationType === "beneficiary" && beneficiaryNotice ? (
            <p className="text-sm text-muted-foreground">{beneficiaryNotice}</p>
          ) : options.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {destinationType === "wallet" ? "You have no wallets yet." : "You have no beneficiaries yet."}{" "}
              <Link href={`/destinations?tab=${destinationType === "wallet" ? "wallets" : "beneficiaries"}`} className={linkClass}>
                {destinationType === "wallet" ? "Create a wallet" : "Add a beneficiary"}
              </Link>
            </p>
          ) : undefined
        }
      >
        {(controlProps) => (
          <Controller
            control={form.control}
            name="destinationId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} name={field.name} disabled={options.length === 0}>
                <SelectTrigger {...controlProps} ref={field.ref} onBlur={field.onBlur} className="h-control data-[size=default]:h-control w-full rounded-control bg-card px-4 text-base shadow-xs">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {options.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.name}
                      {option.detail ? ` · ${option.detail}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        )}
      </FormField>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-medium text-label">Allocation Method &amp; Value</legend>
        <Controller
          control={form.control}
          name="method"
          render={({ field }) => (
            <RadioGroup
              value={field.value}
              onValueChange={(value) => {
                field.onChange(value);
                form.setValue("value", "");
              }}
              className="flex w-fit gap-1 rounded-xl bg-muted p-1"
            >
              {(
                [
                  { value: "fixed", label: "Fixed Amount (₦)" },
                  { value: "percentage", label: "Percentage (%)" },
                ] as const
              ).map((option) => (
                <label
                  key={option.value}
                  htmlFor={`rule-method-${option.value}`}
                  className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm text-gray-800 has-[[data-state=checked]]:bg-card has-[[data-state=checked]]:font-semibold has-[[data-state=checked]]:text-foreground"
                >
                  <RadioGroupItem id={`rule-method-${option.value}`} value={option.value} />
                  {option.label}
                </label>
              ))}
            </RadioGroup>
          )}
        />
        <FormField id="rule-value" label={method === "percentage" ? "Percentage of salary" : "Amount each month"} error={errors.value?.message}>
          {(controlProps) => {
            const describedBy = [controlProps["aria-describedby"], "rule-after-this"].filter(Boolean).join(" ");
            return method === "percentage" ? (
              <div className="relative">
                <Input {...controlProps} aria-describedby={describedBy} inputMode="decimal" placeholder="e.g. 15" className="pr-10" {...form.register("value")} />
                <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-muted-foreground">
                  %
                </span>
              </div>
            ) : (
              <MoneyInput {...controlProps} aria-describedby={describedBy} placeholder="amount in naira" {...form.register("value")} />
            );
          }}
        </FormField>
        <AfterThisRule control={form.control} incomeKobo={incomeKobo} rules={rules} editingId={editing?.id} />
      </fieldset>

      <Button type="submit" size="lg" className="mt-2 w-full" disabled={Boolean(existing)}>
        Review rule
      </Button>
    </form>
  );
}
