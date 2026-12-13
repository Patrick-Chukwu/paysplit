"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Onboarding } from "@/features/auth/types";
import type { SavedBeneficiary } from "@/features/beneficiaries/components/beneficiary-form";
import { getSetupProgress } from "@/features/kyc/api";
import { queryKeys } from "@/lib/query-keys";
import { completedSteps, nextIncomplete, SETUP_STEPS, type SetupStepId } from "../steps";
import { SetupStepFrame } from "./setup-step-frame";
import { SetupStepper } from "./setup-stepper";
import { BeneficiaryStep, IncomeStep, RuleStep, WalletStep } from "./setup-steps";

type SetupChecklistModalProps = {
  open: boolean;
  /** Closes the checklist. Whatever was saved stays saved; nothing else is marked done. */
  onClose: () => void;
};

function ChecklistSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-5 px-6 pb-6">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-[5.25rem] w-full" />
      <Skeleton className="h-[5.25rem] w-full" />
    </div>
  );
}

function Checklist({ checklist, onClose }: { checklist: Onboarding["setupChecklist"]; onClose: () => void }) {
  const queryClient = useQueryClient();
  const done = completedSteps(checklist);
  // Opens at the first step the API says is not done; -1 when everything is.
  const [index, setIndex] = useState(() => nextIncomplete(done));
  const [createdWalletId, setCreatedWalletId] = useState<string | null>(null);
  const [createdBeneficiary, setCreatedBeneficiary] = useState<SavedBeneficiary | null>(null);
  // Steps saved in this session, so the stepper marks them before the progress refetch lands.
  const [saved, setSaved] = useState<ReadonlySet<SetupStepId>>(new Set());
  const allDone = new Set([...done, ...saved]);
  const step = SETUP_STEPS[index];

  /** Moves on from a step to the next one not yet done, or finishes when there is none. */
  function advance(from: number, alsoDone?: SetupStepId) {
    const doneNow = alsoDone ? new Set([...allDone, alsoDone]) : allDone;
    const next = nextIncomplete(doneNow, from);
    setIndex(next === -1 ? Math.min(from + 1, SETUP_STEPS.length - 1) : next);
  }

  function markSaved(id: SetupStepId, from: number) {
    setSaved((current) => new Set([...current, id]));
    advance(from, id);
  }

  async function finish() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.setup.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.wallets.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.beneficiaries.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.splitRules.all }),
    ]);
    onClose();
    toast.success("Setup complete. Your salary partitions are ready.");
  }

  const nav = { onBack: () => setIndex(Math.max(0, index - 1)), onNext: () => advance(index) };

  return (
    <>
      <div className="px-6 pb-5">
        <SetupStepper current={step?.id ?? null} done={allDone} />
      </div>
      {/* Keyed so each step mounts fresh: its heading takes focus and its form starts clean. */}
      <div key={step?.id ?? "complete"} className="flex min-h-0 flex-1 flex-col">
        {!step ? (
          <SetupStepFrame title="You're all set" primary={{ label: "Go to Dashboard", onClick: onClose }}>
            <p className="text-base text-foreground">Your salary, wallet, beneficiary and split rule are all set up.</p>
          </SetupStepFrame>
        ) : step.id === "income" ? (
          <IncomeStep done={allDone.has("income")} {...nav} onSkip={onClose} onNext={() => markSaved("income", index)} />
        ) : step.id === "wallet" ? (
          <WalletStep
            done={allDone.has("wallet")}
            {...nav}
            onCreated={(walletId) => {
              setCreatedWalletId(walletId);
              markSaved("wallet", index);
            }}
          />
        ) : step.id === "beneficiary" ? (
          <BeneficiaryStep
            done={allDone.has("beneficiary")}
            {...nav}
            onCreated={(beneficiary) => {
              setCreatedBeneficiary(beneficiary);
              markSaved("beneficiary", index);
            }}
          />
        ) : (
          <RuleStep
            done={allDone.has("rule")}
            {...nav}
            createdWalletId={createdWalletId}
            createdBeneficiary={createdBeneficiary}
            onFinished={finish}
            onClose={onClose}
          />
        )}
      </div>
    </>
  );
}

function ChecklistContent({ onClose }: { onClose: () => void }) {
  // The starting step is fixed on first render, so it must come from fresh
  // progress, not a cached copy from before steps were done elsewhere.
  const progress = useQuery({
    queryKey: queryKeys.setup.progress(),
    queryFn: ({ signal }) => getSetupProgress(signal),
    refetchOnMount: "always",
  });
  const fresh = {
    data: progress.isFetchedAfterMount ? progress.data : undefined,
    isPending: !progress.isFetchedAfterMount && !progress.isError,
    refetch: progress.refetch,
  };
  return (
    // The margin keeps the shared error panel off the modal's edges.
    <div className="flex min-h-0 flex-1 flex-col [&>[role=alert]]:mx-6 [&>[role=alert]]:mb-6">
      <QueryState query={fresh} loading={<ChecklistSkeleton />} errorMessage="We could not load your setup progress.">
        {/* Read once: the checklist then keeps its own place as steps are saved and progress refetches. */}
        {(data) => <Checklist checklist={data.onboarding.setupChecklist} onClose={onClose} />}
      </QueryState>
    </div>
  );
}

/**
 * "Configure your Salary Partitions": the four setup steps in a modal over
 * the dashboard, opened with ?setup=1. It opens at the first step GET
 * /setup/progress says is not done; each step saves before moving on, and
 * closing keeps whatever has been saved.
 */
export function SetupChecklistModal({ open, onClose }: SetupChecklistModalProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent
        showCloseButton={false}
        aria-modal="true"
        // The step heading takes focus itself once the step has loaded.
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="flex max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-2xl bg-card p-0 ring-0 sm:max-w-170"
      >
        <div className="flex flex-col gap-1 bg-linear-to-b from-gray-50 to-card px-6 pt-8 pb-5 text-center">
          <DialogTitle className="text-2xl font-medium text-foreground">Configure your Salary Partitions</DialogTitle>
          <DialogDescription className="text-sm text-slate-600">Complete 4 steps to activate automated payroll distribution.</DialogDescription>
        </div>
        {open ? <ChecklistContent onClose={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}
