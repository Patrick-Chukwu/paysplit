import { CircleAlertIcon, CircleCheckIcon, CircleXIcon, ClockIcon } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/utils";
import { RUN_STATUS_LABELS, type RunStatus } from "../run-status";

const STYLES: Record<RunStatus, { icon: ComponentType<SVGProps<SVGSVGElement>>; className: string }> = {
  successful: { icon: CircleCheckIcon, className: "border-success/40 bg-success/10" },
  partially_completed: { icon: CircleAlertIcon, className: "border-warning/50 bg-warning/10" },
  failed: { icon: CircleXIcon, className: "border-destructive/40 bg-destructive/10" },
  pending: { icon: ClockIcon, className: "border-blue-200 bg-blue-50" },
};

/** A run or rule outcome as a pill. Each status has its own icon and text, so colour is never the only cue. */
export function RunStatusBadge({ status, className }: { status: RunStatus; className?: string }) {
  const { icon: Icon, className: statusClass } = STYLES[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-foreground", statusClass, className)}>
      <Icon aria-hidden="true" className="size-3.5" />
      {RUN_STATUS_LABELS[status]}
    </span>
  );
}
