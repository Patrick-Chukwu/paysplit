"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeftRightIcon } from "lucide-react";
import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { MoneyInput } from "@/components/ui/money-input";
import { PendingButton } from "@/components/ui/pending-button";
import { useCanTransact } from "@/features/kyc/hooks";
import { formatKobo } from "@/lib/money";
import { useFormErrors } from "@/lib/use-form-errors";
import { moveWalletFunds } from "../api";
import { toWalletFormError } from "../errors";
import { useRefreshAfterWalletChange } from "../hooks";
import { moveAmountSchema, type WalletDetail } from "../schemas";

type Step = { kind: "amount" } | { kind: "confirm"; amount: number };

function MoveForm({ wallet, onDone }: { wallet: WalletDetail; onDone: () => void }) {
  const available = wallet.stats.availableBalance;
  const schema = useMemo(() => moveAmountSchema(available), [available]);
  const form = useForm<{ amount: string }, unknown, { amount: number }>({ resolver: zodResolver(schema), defaultValues: { amount: "" } });
  const toMessage = (error: unknown) => toWalletFormError(error, "move");
  const { formError, alertRef, showError, clearFormError } = useFormErrors(form, toMessage);
  const refresh = useRefreshAfterWalletChange();
  const mutation = useMutation({ mutationFn: (amount: number) => moveWalletFunds(wallet.id, amount) });
  const [step, setStep] = useState<Step>({ kind: "amount" });

  async function confirm(amount: number) {
    clearFormError();
    try {
      await mutation.mutateAsync(amount);
      await refresh();
      toast.success(`${formatKobo(amount)} moved to your salary account.`);
      onDone();
    } catch (error) {
      setStep({ kind: "amount" });
      showError(error);
    }
  }

  if (step.kind === "confirm") {
    return (
      <div className="flex flex-col gap-5">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 rounded-2xl border border-border p-4 text-sm">
          <dt className="text-muted-foreground">From</dt>
          <dd className="text-right font-medium text-foreground">{wallet.name}</dd>
          <dt className="text-muted-foreground">To</dt>
          <dd className="text-right font-medium text-foreground">Your salary account</dd>
          <dt className="text-muted-foreground">Amount</dt>
          <dd className="text-right text-lg font-semibold text-foreground tabular-nums">{formatKobo(step.amount)}</dd>
        </dl>
        <div className="grid gap-3 sm:grid-cols-2">
          <Button variant="outline" size="lg" onClick={() => setStep({ kind: "amount" })} disabled={mutation.isPending}>
            Change amount
          </Button>
          {/* Disabled while pending, so a second press cannot send the move twice. */}
          <PendingButton size="lg" onClick={() => confirm(step.amount)} pending={mutation.isPending} pendingLabel="Moving…">
            Move {formatKobo(step.amount)}
          </PendingButton>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(({ amount }) => setStep({ kind: "confirm", amount }))} className="flex flex-col gap-5">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <FormField
        id="move-amount"
        label="Amount to move"
        error={form.formState.errors.amount?.message}
        hint={<p className="text-sm text-muted-foreground">Available: {formatKobo(available)}</p>}
      >
        {(controlProps) => <MoneyInput {...controlProps} placeholder="50,000" {...form.register("amount")} />}
      </FormField>
      <Button type="submit" size="lg">
        Review move
      </Button>
    </form>
  );
}

/**
 * Moves money from a wallet back to the salary account: amount, then a
 * confirmation showing source, destination and amount. Unavailable, with the
 * reason and the next step, until the user may transact.
 */
export function MoveFundsDialog({ wallet }: { wallet: WalletDetail }) {
  const [open, setOpen] = useState(false);
  const permission = useCanTransact();
  const reasonId = useId();
  const empty = wallet.stats.availableBalance === 0;

  if (!permission.canTransact || empty) {
    const reason = permission.isLoading ? null : empty ? "This wallet has no money to move." : permission.reason;
    return (
      <div className="flex flex-col items-end gap-1">
        <Button size="md" disabled aria-describedby={reason ? reasonId : undefined}>
          <ArrowLeftRightIcon aria-hidden="true" />
          Move
        </Button>
        {reason ? (
          <p id={reasonId} className="max-w-xs text-right text-sm text-muted-foreground">
            {reason}{" "}
            {!empty && permission.nextStep ? (
              <Link href={permission.nextStep.href} className="rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring">
                {permission.nextStep.label}
              </Link>
            ) : null}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="md">
          <ArrowLeftRightIcon aria-hidden="true" />
          Move
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Move to salary account</DialogTitle>
          <DialogDescription>Move money from {wallet.name} back to your salary account.</DialogDescription>
        </DialogHeader>
        {/* Keyed on open, so reopening starts again at the amount. */}
        {open ? <MoveForm wallet={wallet} onDone={() => setOpen(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}
