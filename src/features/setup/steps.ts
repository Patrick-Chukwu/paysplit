import type { Onboarding } from "@/features/auth/types";

export type SetupStepId = "income" | "wallet" | "beneficiary" | "rule";

/** The checklist's steps in order, with the stepper's two-line labels and the flag that marks each done. */
export const SETUP_STEPS: readonly {
  id: SetupStepId;
  label: string;
  detail: string;
  flag: keyof Onboarding["setupChecklist"];
}[] = [
  { id: "income", label: "Income", detail: "Salary Info", flag: "salaryDateSet" },
  { id: "wallet", label: "Wallets", detail: "Savings Pocket", flag: "hasWallet" },
  { id: "beneficiary", label: "Recipients", detail: "Beneficiary", flag: "hasBeneficiary" },
  { id: "rule", label: "Rules", detail: "Split Strategy", flag: "hasSplitRule" },
];

/** Which steps the API says are done, from GET /setup/progress. */
export function completedSteps(checklist: Onboarding["setupChecklist"]): ReadonlySet<SetupStepId> {
  return new Set(SETUP_STEPS.filter((step) => checklist[step.flag]).map((step) => step.id));
}

/** The index of the first step after `from` that is not done, or -1 when every later step is done. */
export function nextIncomplete(done: ReadonlySet<SetupStepId>, from = -1): number {
  return SETUP_STEPS.findIndex((step, index) => index > from && !done.has(step.id));
}
