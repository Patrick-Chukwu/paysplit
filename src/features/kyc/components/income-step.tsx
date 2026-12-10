"use client";

import { useRefreshOnboarding } from "../hooks";
import { IncomeForm } from "./income-form";
import { StepFrame } from "./step-frame";

/** Step 4: where the salary comes from, how much, and on which day. */
export function IncomeStep() {
  const refresh = useRefreshOnboarding();
  return (
    <StepFrame title="Salary income source" description="Tell us about your salary so we can plan your splits around payday.">
      <IncomeForm idPrefix="income" submitLabel="Save and finish" onSaved={refresh} fullWidthSubmit />
    </StepFrame>
  );
}
