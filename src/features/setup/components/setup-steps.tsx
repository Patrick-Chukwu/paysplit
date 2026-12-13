"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleCheckIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Controller, useForm, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { QueryState } from "@/components/ui/query-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { BeneficiaryFields, useBeneficiaryForm, type SavedBeneficiary } from "@/features/beneficiaries/components/beneficiary-form";
import { useBanks } from "@/features/beneficiaries/hooks";
import { useCategories } from "@/features/categories/hooks";
import type { Category } from "@/features/categories/schemas";
import { useCanTransact } from "@/features/kyc/hooks";
import { createSplitRule } from "@/features/split-rules/api";
import { SplitRuleFields, useSplitRuleForm } from "@/features/split-rules/components/split-rule-form";
import { toPayload } from "@/features/split-rules/form";
import { useAllSplitRules, useSplitRulesSummary } from "@/features/split-rules/hooks";
import { toExistingRule } from "@/features/split-rules/schemas";
import { createWallet } from "@/features/wallets/api";
import { WalletBasicsFields, walletFormDefaults } from "@/features/wallets/components/wallet-form";
import { toWalletFormError } from "@/features/wallets/errors";
import { useAccentColors, useWallets } from "@/features/wallets/hooks";
import { walletFormSchema, type AccentColor, type WalletFormInput, type WalletFormOutput } from "@/features/wallets/schemas";
import { formatKobo } from "@/lib/money";
import { queryKeys } from "@/lib/query-keys";
import { useFormErrors } from "@/lib/use-form-errors";
import { IncomeFields, useIncomeForm } from "./income-form";
import { SetupStepFrame, type SetupFooterAction } from "./setup-step-frame";

const linkClass = "rounded-sm font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring";

/** What every step gets from the modal: whether the API already has it, and the ways out of it. */
export type SetupStepProps = {
  /** Done according to GET /setup/progress: the step is shown for viewing and nothing is saved again. */
  done: boolean;
  onBack: () => void;
  onNext: () => void;
};

function FieldsSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-5">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-[5.25rem] w-full" />
      ))}
    </div>
  );
}

/** A done step seen again with Go Back: what is already saved, and where to change it. */
function AlreadyDone({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 text-base text-foreground">
      <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-green-700" />
      <span>{children}</span>
    </p>
  );
}

/**
 * Says the step needs verification, with the next verification step. While a
 * review is pending there is nothing to do, so the shared reason is shown instead of a link.
 */
function VerifyFirst({ action }: { action: string }) {
  const permission = useCanTransact();
  return (
    <p role="note" className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-foreground">
      <span className="font-medium">Verify your identity to {action}.</span>{" "}
      {permission.nextStep ? (
        <Link href={permission.nextStep.href} className={linkClass}>
          {permission.nextStep.label}
        </Link>
      ) : (
        permission.reason
      )}
    </p>
  );
}

/** Step 1: employer, salary and payday. Skip closes the checklist and keeps what is done. */
export function IncomeStep({ done, onNext, onSkip }: SetupStepProps & { onSkip: () => void }) {
  const queryClient = useQueryClient();
  const state = useIncomeForm({
    onSaved: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.setup.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
        // The rule step checks allocations against the salary in the rules summary.
        queryClient.invalidateQueries({ queryKey: queryKeys.splitRules.summary() }),
      ]);
      onNext();
    },
  });
  const skip: SetupFooterAction = { label: "Skip", onClick: onSkip };

  if (done) {
    return (
      <SetupStepFrame title="Salary Income Source" secondary={skip} primary={{ label: "Next", onClick: onNext }}>
        <AlreadyDone>
          Your salary details are saved. You can change them in{" "}
          <Link href="/settings/salary-account" className={linkClass}>
            Settings
          </Link>
          .
        </AlreadyDone>
      </SetupStepFrame>
    );
  }
  return (
    <SetupStepFrame
      title="Salary Income Source"
      onSubmit={state.onSubmit}
      secondary={skip}
      primary={{ label: "Next", submit: true, pending: state.pending }}
    >
      <IncomeFields state={state} idPrefix="setup-income" layout="columns" />
    </SetupStepFrame>
  );
}

/** The accent colour as a select, as the checklist frame draws it: a swatch and its name in every option. */
function AccentColorSelect({ form, colours }: { form: UseFormReturn<WalletFormInput, unknown, WalletFormOutput>; colours: readonly AccentColor[] }) {
  return (
    <FormField id="wallet-accent" label="Accent Color" error={form.formState.errors.accentColor?.message}>
      {(controlProps) => (
        <Controller
          control={form.control}
          name="accentColor"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange} name={field.name}>
              <SelectTrigger {...controlProps} ref={field.ref} onBlur={field.onBlur} size="control" className="w-full rounded-control bg-card px-4 text-base shadow-xs">
                <SelectValue placeholder="Choose a colour" />
              </SelectTrigger>
              <SelectContent>
                {colours.map((colour) => (
                  <SelectItem key={colour.key} value={colour.key}>
                    <span aria-hidden="true" className="size-6 shrink-0 rounded-full" style={{ backgroundColor: colour.hex }} />
                    <span className="capitalize">{colour.key}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      )}
    </FormField>
  );
}

function WalletForm({
  colours,
  categories,
  onCreated,
  onBack,
}: {
  colours: AccentColor[];
  categories: Category[];
  onCreated: (walletId: string) => void;
  onBack: () => void;
}) {
  const queryClient = useQueryClient();
  const form = useForm<WalletFormInput, unknown, WalletFormOutput>({
    resolver: zodResolver(walletFormSchema),
    defaultValues: walletFormDefaults(undefined, colours),
  });
  const { formError, alertRef, showError, clearFormError } = useFormErrors(form, (error: unknown) => toWalletFormError(error, "save"));
  const mutation = useMutation({ mutationFn: createWallet });

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      const wallet = await mutation.mutateAsync(values);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.wallets.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.setup.all }),
      ]);
      onCreated(wallet.id);
    } catch (error) {
      showError(error);
    }
  });

  return (
    <SetupStepFrame
      title="Create First Wallet"
      onSubmit={onSubmit}
      secondary={{ label: "Go Back", onClick: onBack }}
      primary={{ label: "Next", submit: true, pending: mutation.isPending }}
    >
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <WalletBasicsFields form={form} categories={categories} accentColor={<AccentColorSelect form={form} colours={colours} />} />
    </SetupStepFrame>
  );
}

/** Step 2: a first wallet. */
export function WalletStep({ done, onBack, onNext, onCreated }: SetupStepProps & { onCreated: (walletId: string) => void }) {
  const categories = useCategories();
  const colours = useAccentColors();
  const both = {
    data: categories.data && colours.data ? { categories: categories.data, colours: colours.data } : undefined,
    isPending: categories.isPending || colours.isPending,
    isError: categories.isError || colours.isError,
    refetch: () => Promise.all([categories.refetch(), colours.refetch()]),
  };
  if (done) {
    return (
      <SetupStepFrame title="Create First Wallet" secondary={{ label: "Go Back", onClick: onBack }} primary={{ label: "Next", onClick: onNext }}>
        <AlreadyDone>
          You already have a wallet. Add more from{" "}
          <Link href="/destinations" className={linkClass}>
            Destinations
          </Link>
          .
        </AlreadyDone>
      </SetupStepFrame>
    );
  }
  if (!both.data) {
    return (
      <SetupStepFrame title="Create First Wallet" secondary={{ label: "Go Back", onClick: onBack }} primary={{ label: "Next", disabled: true }}>
        <QueryState query={both} loading={<FieldsSkeleton rows={2} />} errorMessage="We could not load the wallet options.">
          {() => null}
        </QueryState>
      </SetupStepFrame>
    );
  }
  return <WalletForm colours={both.data.colours} categories={both.data.categories} onCreated={onCreated} onBack={onBack} />;
}

function BeneficiaryForm({
  locked,
  onCreated,
  onBack,
  onNext,
}: {
  locked: boolean;
  onCreated: (beneficiary: SavedBeneficiary) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const queryClient = useQueryClient();
  const banks = useBanks();
  const categories = useCategories();
  const state = useBeneficiaryForm();
  const both = {
    data: banks.data && categories.data ? { banks: banks.data, categories: categories.data } : undefined,
    isPending: banks.isPending || categories.isPending,
    isError: banks.isError || categories.isError,
    refetch: () => Promise.all([banks.refetch(), categories.refetch()]),
  };
  const onSubmit = state.submit(async (beneficiary) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.beneficiaries.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.setup.all }),
    ]);
    onCreated(beneficiary);
  });

  return (
    <SetupStepFrame
      title="Create First Recipient/Beneficiary"
      onSubmit={locked ? undefined : onSubmit}
      secondary={{ label: "Go Back", onClick: onBack }}
      // Without verification the API refuses beneficiaries, so the user moves on to the rule step instead.
      primary={
        locked
          ? { label: "Next", onClick: onNext }
          : { label: "Create Split Rule", submit: true, pending: state.pending, disabled: !state.confirmed }
      }
    >
      {locked ? <VerifyFirst action="add beneficiaries" /> : null}
      <QueryState query={both} loading={<FieldsSkeleton rows={3} />} errorMessage="We could not load the list of banks.">
        {(data) => (
          <fieldset disabled={locked} className="flex min-w-0 flex-col gap-5 rounded-2xl border border-slate-200 p-5 disabled:opacity-60">
            <legend className="sr-only">Beneficiary details</legend>
            <BeneficiaryFields state={state} banks={data.banks} categories={data.categories} />
          </fieldset>
        )}
      </QueryState>
      {locked ? null : (
        // Beneficiaries are optional: a first rule can pay a wallet instead, so the user may move on without one.
        <Button type="button" variant="link" className="self-end px-0 text-slate-600" onClick={onNext} disabled={state.pending}>
          Skip this step
        </Button>
      )}
    </SetupStepFrame>
  );
}

/**
 * Step 3: a first beneficiary. The API needs verification for this, so
 * without it the form is shown disabled with the reason, and Next moves on.
 */
export function BeneficiaryStep({ done, onBack, onNext, onCreated }: SetupStepProps & { onCreated: (beneficiary: SavedBeneficiary) => void }) {
  const permission = useCanTransact();
  if (done) {
    return (
      <SetupStepFrame title="Create First Recipient/Beneficiary" secondary={{ label: "Go Back", onClick: onBack }} primary={{ label: "Next", onClick: onNext }}>
        <AlreadyDone>
          You already have a beneficiary. Add more from{" "}
          <Link href="/destinations?tab=beneficiaries" className={linkClass}>
            Destinations
          </Link>
          .
        </AlreadyDone>
      </SetupStepFrame>
    );
  }
  if (permission.isLoading) {
    return (
      <SetupStepFrame title="Create First Recipient/Beneficiary" secondary={{ label: "Go Back", onClick: onBack }} primary={{ label: "Create Split Rule", disabled: true }}>
        <FieldsSkeleton rows={3} />
      </SetupStepFrame>
    );
  }
  return (
    <BeneficiaryForm locked={!permission.canTransact} onBack={onBack} onNext={onNext} onCreated={onCreated} />
  );
}

type RuleStepProps = SetupStepProps & {
  createdWalletId: string | null;
  createdBeneficiary: SavedBeneficiary | null;
  onFinished: () => Promise<void>;
  onClose: () => void;
};

const FINISH_LABEL = "Complete Setup & Launch Dashboard";

function RuleForm({
  incomeKobo,
  rules,
  wallets,
  createdWalletId,
  createdBeneficiary,
  onFinished,
  onBack,
}: Pick<RuleStepProps, "createdWalletId" | "createdBeneficiary" | "onFinished" | "onBack"> & {
  incomeKobo: number;
  rules: ReturnType<typeof toExistingRule>[];
  wallets: { id: string; name: string }[];
}) {
  // The destination made earlier in this flow is preselected; failing that, the only wallet there is.
  const initialDestination = createdBeneficiary
    ? { type: "beneficiary" as const, id: createdBeneficiary.id }
    : createdWalletId
      ? { type: "wallet" as const, id: createdWalletId }
      : wallets.length === 1 && wallets[0]
        ? { type: "wallet" as const, id: wallets[0].id }
        : undefined;
  const state = useSplitRuleForm({ incomeKobo, rules, initialDestination });
  const mutation = useMutation({ mutationFn: createSplitRule });
  // Beneficiary items have not been sampled, so only the one added in this flow can be offered.
  const beneficiaries = createdBeneficiary ? [{ id: createdBeneficiary.id, name: createdBeneficiary.accountName }] : [];

  const onSubmit = state.form.handleSubmit(async (rule) => {
    state.clearFormError();
    try {
      await mutation.mutateAsync(toPayload(rule, "active"));
      await onFinished();
    } catch (error) {
      state.showError(error);
    }
  });

  return (
    <SetupStepFrame
      title="Create First Split Rule"
      onSubmit={onSubmit}
      secondary={{ label: "Go Back", onClick: onBack }}
      primary={{ label: FINISH_LABEL, submit: true, pending: mutation.isPending, pendingLabel: "Saving your rule…", disabled: Boolean(state.existing) }}
    >
      <SplitRuleFields
        state={state}
        incomeKobo={incomeKobo}
        rules={rules}
        wallets={wallets}
        beneficiaries={beneficiaries}
        beneficiaryNotice="Add a beneficiary in the previous step to send money to one here."
        priorityControl="select"
      />
    </SetupStepFrame>
  );
}

/**
 * Step 4: a first split rule, checked against the salary with the same
 * allocation maths as the split rules page. Creating rules needs
 * verification, so without it the step explains why and closes instead.
 */
export function RuleStep({ done, onBack, onClose, ...props }: RuleStepProps) {
  const permission = useCanTransact();
  const summary = useSplitRulesSummary();
  const rules = useAllSplitRules();
  const wallets = useWallets();
  const all = {
    data: summary.data && rules.data && wallets.data ? { summary: summary.data, rules: rules.data, wallets: wallets.data } : undefined,
    isPending: summary.isPending || rules.isPending || wallets.isPending || permission.isLoading,
    isError: summary.isError || rules.isError || wallets.isError,
    refetch: () => Promise.all([summary.refetch(), rules.refetch(), wallets.refetch()]),
  };
  const back = { label: "Go Back", onClick: onBack };
  const close = { label: "Go to Dashboard", onClick: onClose };

  if (done) {
    return (
      <SetupStepFrame title="Create First Split Rule" secondary={back} primary={close}>
        <AlreadyDone>
          You already have a split rule. Manage your rules from{" "}
          <Link href="/split-rules" className={linkClass}>
            Split Rules
          </Link>
          .
        </AlreadyDone>
      </SetupStepFrame>
    );
  }
  if (!permission.isLoading && !permission.canTransact) {
    return (
      <SetupStepFrame title="Create First Split Rule" secondary={back} primary={close}>
        <VerifyFirst action="create split rules" />
      </SetupStepFrame>
    );
  }
  if (!all.data || all.isPending) {
    return (
      <SetupStepFrame title="Create First Split Rule" secondary={back} primary={{ label: FINISH_LABEL, disabled: true }}>
        <QueryState query={all} loading={<FieldsSkeleton rows={4} />} errorMessage="We could not load your salary, rules and wallets.">
          {() => null}
        </QueryState>
      </SetupStepFrame>
    );
  }
  if (all.data.summary.baselineSalary === null) {
    return (
      <SetupStepFrame title="Create First Split Rule" secondary={back} primary={close}>
        <p className="text-sm text-foreground">Add your monthly salary in the first step, so your rule can be checked against it.</p>
      </SetupStepFrame>
    );
  }
  return (
    <RuleForm
      {...props}
      onBack={onBack}
      incomeKobo={all.data.summary.baselineSalary}
      rules={all.data.rules.data.map(toExistingRule)}
      wallets={all.data.wallets.map((wallet) => ({ id: wallet.id, name: `${wallet.name} (current bal: ${formatKobo(wallet.balance)})` }))}
    />
  );
}
