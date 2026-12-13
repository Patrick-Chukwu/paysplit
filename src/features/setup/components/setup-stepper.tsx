import { BriefcaseIcon, CheckIcon, FileTextIcon, WalletIcon, WorkflowIcon, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { SETUP_STEPS, type SetupStepId } from "../steps";

const ICONS: Record<SetupStepId, LucideIcon> = {
  income: BriefcaseIcon,
  wallet: WalletIcon,
  beneficiary: FileTextIcon,
  rule: WorkflowIcon,
};

const STATE_TEXT = { done: "completed", current: "current step", upcoming: "not started" } as const;

/**
 * The checklist's four steps across the top of the modal. Done steps are
 * filled and carry a check, the current one has a blue ring, and the rest
 * are outlined; each also says its state in text.
 */
export function SetupStepper({ current, done }: { current: SetupStepId | null; done: ReadonlySet<SetupStepId> }) {
  return (
    <ol aria-label="Setup steps" className="grid grid-cols-4">
      {SETUP_STEPS.map((step, index) => {
        const state = step.id === current ? "current" : done.has(step.id) ? "done" : "upcoming";
        const Icon = ICONS[step.id];
        const last = index === SETUP_STEPS.length - 1;
        return (
          <li key={step.id} aria-current={state === "current" ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
            {last ? null : (
              <span
                aria-hidden="true"
                className={cn("absolute top-6 left-[calc(50%+1.5rem)] h-0.5 w-[calc(100%-3rem)]", done.has(step.id) ? "bg-primary" : "bg-slate-200")}
              />
            )}
            <span
              aria-hidden="true"
              className={cn(
                "relative flex size-12 items-center justify-center rounded-control",
                state === "upcoming" ? "border border-slate-200 bg-card text-slate-500" : "bg-blue-100 text-blue-600",
                state === "current" && "ring-2 ring-primary",
              )}
            >
              <Icon className="size-5" />
              {state === "done" ? (
                <span className="absolute -top-1.5 -right-1.5 flex size-4.5 items-center justify-center rounded-full bg-primary text-white">
                  <CheckIcon className="size-3" strokeWidth={3} />
                </span>
              ) : null}
            </span>
            <span className="flex flex-col">
              <span className={cn("text-sm text-foreground sm:text-base", state === "current" && "font-medium")}>{step.label}</span>
              <span className="text-xs text-slate-600">{step.detail}</span>
              <span className="sr-only">, {STATE_TEXT[state]}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
