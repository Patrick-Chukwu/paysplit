import { CircleAlertIcon, CircleCheckIcon, CircleDashedIcon, CircleXIcon, ClockIcon, LoaderIcon } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/utils";
import { VERIFICATION_COPY, type VerificationState } from "../verification";

const STYLES: Record<VerificationState, { icon: ComponentType<SVGProps<SVGSVGElement>>; className: string }> = {
  not_started: { icon: CircleDashedIcon, className: "border-border bg-muted text-foreground" },
  in_progress: { icon: LoaderIcon, className: "border-blue-200 bg-blue-50 text-blue-800" },
  pending_review: { icon: ClockIcon, className: "border-warning/40 bg-warning/10 text-foreground" },
  action_required: { icon: CircleAlertIcon, className: "border-warning/40 bg-warning/10 text-foreground" },
  approved: { icon: CircleCheckIcon, className: "border-success/40 bg-success/10 text-foreground" },
  rejected: { icon: CircleXIcon, className: "border-destructive/40 bg-destructive/10 text-foreground" },
};

/** The verification state as a small labelled pill. The icon and text carry the meaning, not just the colour. */
export function VerificationBadge({ state, className }: { state: VerificationState; className?: string }) {
  const { icon: Icon, className: stateClassName } = STYLES[state];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        stateClassName,
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {VERIFICATION_COPY[state].label}
    </span>
  );
}
