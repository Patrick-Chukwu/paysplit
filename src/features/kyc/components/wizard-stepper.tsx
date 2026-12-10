import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { WIZARD_STEPS, type WizardStepId } from "../wizard";

/**
 * The step list on the left of the KYC designs. Steps are not links: done
 * steps stay done and the user cannot jump ahead. Each step says in text
 * whether it is done, current or still to do.
 */
export function WizardStepper({ current, completed }: { current: WizardStepId | null; completed: ReadonlySet<WizardStepId> }) {
  return (
    <ol aria-label="Onboarding steps" className="flex flex-col gap-6">
      {WIZARD_STEPS.map((step, index) => {
        const done = completed.has(step.id);
        const isCurrent = step.id === current;
        return (
          <li key={step.id} aria-current={isCurrent ? "step" : undefined} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold",
                done && "border-foreground bg-foreground text-white",
                isCurrent && !done && "border-primary bg-primary text-white",
                !done && !isCurrent && "border-gray-500 text-gray-700",
              )}
            >
              {done ? <CheckIcon className="size-4" strokeWidth={3} /> : index + 1}
            </span>
            <span className="flex flex-col">
              <span className={cn("text-base", isCurrent ? "font-semibold text-foreground" : "text-foreground")}>{step.title}</span>
              <span className="text-sm text-muted-foreground">
                {done ? "Done" : isCurrent ? "Current step" : "To do"} · {step.description}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
