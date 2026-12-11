"use client";

import { useMutation } from "@tanstack/react-query";
import { PauseIcon, PencilIcon, PlayIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormAlert } from "@/components/ui/form-alert";
import { PageHeader } from "@/components/ui/page-header";
import { PendingButton } from "@/components/ui/pending-button";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { formatKobo } from "@/lib/money";
import { cn } from "@/lib/utils";
import { deleteSplitRule, updateSplitRule } from "../api";
import { useRefreshAfterRuleChange, useSplitRule } from "../hooks";
import type { SplitRule } from "../schemas";
import { MethodBadge, PausedBadge } from "./method-badge";

const textLinkClass = "rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring";

/** A failed pause, resume or delete, in words for the user. Server text is never shown. */
function actionErrorMessage(error: unknown, action: "pause" | "resume" | "delete"): string {
  if (error instanceof ApiError) {
    if (error.status === 0) return "We could not reach PaySplit. Check your internet connection and try again.";
    if (error.code === "ALLOCATION_EXCEEDS_SALARY") return "Resuming this rule would allocate more than your monthly salary. Lower it or pause another rule first.";
    if (error.code === "KYC_REQUIRED") return "Verify your identity before changing split rules.";
  }
  return `We could not ${action} this rule. Please try again.`;
}

function DeleteRuleDialog({ rule }: { rule: SplitRule }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const refresh = useRefreshAfterRuleChange();
  const mutation = useMutation({ mutationFn: () => deleteSplitRule(rule.id) });

  async function confirm() {
    try {
      await mutation.mutateAsync();
      await refresh();
      toast.success(`${rule.name} deleted.`);
      router.replace("/split-rules");
    } catch {
      // Shown from mutation.error below.
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) mutation.reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="destructive" size="lg">
          <Trash2Icon aria-hidden="true" />
          Delete
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Delete {rule.name}?</DialogTitle>
          <DialogDescription>
            Future salaries will no longer be split to {rule.destination.name}. Money already moved stays where it is. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {mutation.isError ? <FormAlert>{actionErrorMessage(mutation.error, "delete")}</FormAlert> : null}
        <DialogFooter className="gap-3 sm:justify-stretch">
          <Button variant="outline" size="lg" className="flex-1" onClick={() => setOpen(false)}>
            Keep rule
          </Button>
          <PendingButton variant="destructive" size="lg" className="flex-1" onClick={confirm} pending={mutation.isPending} pendingLabel="Deleting…">
            Delete rule
          </PendingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PauseResumeButton({ rule }: { rule: SplitRule }) {
  const refresh = useRefreshAfterRuleChange();
  const next = rule.status === "active" ? "paused" : "active";
  const mutation = useMutation({
    mutationFn: () => updateSplitRule(rule.id, { status: next }),
    onSuccess: async () => {
      await refresh();
      toast.success(next === "paused" ? `${rule.name} paused.` : `${rule.name} resumed.`);
    },
    onError: (error) => toast.error(actionErrorMessage(error, next === "paused" ? "pause" : "resume")),
  });
  return (
    <PendingButton
      variant="outline"
      size="lg"
      onClick={() => mutation.mutate()}
      pending={mutation.isPending}
      pendingLabel={next === "paused" ? "Pausing…" : "Resuming…"}
    >
      {next === "paused" ? <PauseIcon aria-hidden="true" /> : <PlayIcon aria-hidden="true" />}
      {next === "paused" ? "Pause" : "Resume"}
    </PendingButton>
  );
}

function Detail({ rule }: { rule: SplitRule }) {
  const destinationHref = rule.destinationType === "wallet" ? `/destinations/wallets/${rule.destination.id}` : undefined;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={rule.name}
        breadcrumbs={[{ label: "Split Rules", href: "/split-rules" }, { label: rule.name }]}
        actions={
          <div className="flex flex-wrap gap-3">
            <Link href={`/split-rules/${rule.id}/edit`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "border-primary text-primary")}>
              <PencilIcon aria-hidden="true" />
              Edit
            </Link>
            <PauseResumeButton rule={rule} />
            <DeleteRuleDialog rule={rule} />
          </div>
        }
      />
      <section aria-labelledby="rule-amount-title" className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <MethodBadge method={rule.method} />
            {rule.status === "paused" ? <PausedBadge /> : null}
          </div>
          <h2 id="rule-amount-title" className="sr-only">
            Amount
          </h2>
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-4xl font-semibold tracking-tight text-foreground tabular-nums">{formatKobo(rule.plannedAmount)}</span>
            <span className="text-sm text-muted-foreground">each month</span>
          </p>
          <p className="text-sm text-foreground">
            Allocated this month: <span className="font-medium tabular-nums">{formatKobo(rule.allocatedThisMonth)}</span>
          </p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border-t border-border pt-5 text-sm">
          <dt className="text-muted-foreground">Rule name</dt>
          <dd className="text-right text-foreground">{rule.name}</dd>
          <dt className="text-muted-foreground">Destination</dt>
          <dd className="text-right text-foreground">
            {destinationHref ? (
              <Link href={destinationHref} className={textLinkClass}>
                {rule.destination.name}
              </Link>
            ) : (
              rule.destination.name
            )}{" "}
            ({rule.destinationType === "wallet" ? "wallet" : "beneficiary"})
          </dd>
          <dt className="text-muted-foreground">Method</dt>
          <dd className="text-right text-foreground">
            {rule.method === "percentage" ? `${rule.displayValue} of salary` : `${rule.displayValue} fixed`}
          </dd>
          <dt className="text-muted-foreground">Priority</dt>
          <dd className="text-right text-foreground">{rule.priority} (lower runs first)</dd>
          <dt className="text-muted-foreground">Status</dt>
          <dd className="text-right text-foreground">{rule.status === "active" ? "Active" : "Paused"}</dd>
        </dl>
      </section>
    </div>
  );
}

/** One split rule, with edit, pause or resume, and delete. */
export function RuleDetail({ id }: { id: string }) {
  const rule = useSplitRule(id);
  return (
    <QueryState
      query={rule}
      loading={
        <div className="flex flex-col gap-6">
          <Skeleton className="h-16 w-72" />
          <Skeleton className="h-72 rounded-3xl" />
        </div>
      }
      errorMessage="We could not load this rule. It may have been deleted."
    >
      {(data) => <Detail rule={data} />}
    </QueryState>
  );
}
