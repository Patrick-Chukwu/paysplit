import { CheckIcon, CircleCheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { WIZARD_STEPS, type WizardStepId } from "../wizard";

type WizardStepperProps = {
  /** The step on screen, which may be a done step the user went back to. */
  current: WizardStepId | null;
  completed: ReadonlySet<WizardStepId>;
};

const STATE_TEXT = { done: "completed", current: "current step", upcoming: "not started" } as const;

/**
 * The step list on the left of the KYC frames. Done steps have a filled
 * check, the current one is blue and bold, and steps to come have an outline
 * check; each also says its state in text for screen readers.
 */
export function WizardStepper({ current, completed }: WizardStepperProps) {
  return (
    <ol aria-label="Onboarding steps" className="flex flex-col items-center gap-6 text-center">
      {WIZARD_STEPS.map((step) => {
        const state = step.id === current ? "current" : completed.has(step.id) ? "done" : "upcoming";
        return (
          <li key={step.id} aria-current={state === "current" ? "step" : undefined} className="flex flex-col items-center gap-3">
            {state === "upcoming" ? (
              <CircleCheckIcon aria-hidden="true" className="size-5.5 text-slate-500" strokeWidth={1.5} />
            ) : (
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-5.5 items-center justify-center rounded-full text-white",
                  state === "current" ? "bg-primary" : "bg-black",
                )}
              >
                <CheckIcon className="size-3.5" strokeWidth={3} />
              </span>
            )}
            <span
              className={cn(
                "text-xl",
                state === "current" && "font-medium text-primary",
                state === "done" && "text-gray-700",
                state === "upcoming" && "text-slate-500",
              )}
            >
              {step.title}
              <span className="sr-only">, {STATE_TEXT[state]}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
