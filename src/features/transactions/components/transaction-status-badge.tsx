import { CircleCheckIcon, CircleXIcon, ClockIcon, Undo2Icon } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/utils";
import { TRANSACTION_STATUSES, type TransactionStatus } from "../filters";

const STYLES: Record<TransactionStatus, { label: string; icon: ComponentType<SVGProps<SVGSVGElement>>; className: string }> = {
  success: { label: "Successful", icon: CircleCheckIcon, className: "border-success/40 bg-success/10" },
  pending: { label: "Pending", icon: ClockIcon, className: "border-blue-200 bg-blue-50" },
  failed: { label: "Failed", icon: CircleXIcon, className: "border-destructive/40 bg-destructive/10" },
  reversed: { label: "Reversed", icon: Undo2Icon, className: "border-border bg-muted" },
};

/**
 * Maps the API's transaction status to one of the four the spec lists.
 * Anything else is shown as pending: an unrecognised status must never read
 * as failed, or as successful.
 */
export function toTransactionStatus(raw: string | null | undefined): TransactionStatus {
  const value = (raw ?? "").trim().toLowerCase();
  return (TRANSACTION_STATUSES as readonly string[]).includes(value) ? (value as TransactionStatus) : "pending";
}

/** A transaction's status with its own icon and text, so colour is never the only cue. */
export function TransactionStatusBadge({ status, className }: { status: TransactionStatus; className?: string }) {
  const { label, icon: Icon, className: statusClass } = STYLES[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-foreground", statusClass, className)}>
      <Icon aria-hidden="true" className="size-3.5" />
      {label}
    </span>
  );
}
