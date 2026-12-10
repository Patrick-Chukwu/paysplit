"use client";

import { useMutation } from "@tanstack/react-query";
import { DownloadIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PendingButton } from "@/components/ui/pending-button";
import { ApiError } from "@/lib/api/client";
import { saveBlob } from "@/lib/download";
import { downloadStatementCsv } from "../api";
import type { TransactionFilters } from "../filters";

function exportErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 0) return "We could not reach PaySplit. Check your internet connection and try again.";
  return "We could not create your statement. Please try again.";
}

/**
 * Downloads a statement CSV for a date range, using the list's other
 * filters. The API only exports CSV; PDF will print a statement view, which
 * needs the transaction rows the list does not show yet.
 */
export function StatementDialog({ filters }: { filters: TransactionFilters }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(filters.from);
  const [to, setTo] = useState(filters.to);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const download = useMutation({
    mutationFn: () => downloadStatementCsv({ ...filters, from, to }),
    onSuccess: ({ blob, filename }) => {
      saveBlob(blob, filename ?? "paysplit-statement.csv");
      toast.success("Your statement has downloaded.");
      setOpen(false);
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (from && to && from > to) {
      setRangeError("The start date must be on or before the end date.");
      return;
    }
    setRangeError(null);
    download.mutate();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setFrom(filters.from);
          setTo(filters.to);
          setRangeError(null);
          download.reset();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="lg">
          <DownloadIcon aria-hidden="true" />
          Export statement
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Export statement</DialogTitle>
          <DialogDescription>A CSV file of your transactions, using the filters you have applied. Leave the dates empty for everything.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          {download.isError ? <FormAlert>{exportErrorMessage(download.error)}</FormAlert> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="statement-from" label="From" error={rangeError ?? undefined}>
              {(controlProps) => <Input {...controlProps} type="date" value={from} onChange={(event) => setFrom(event.target.value)} />}
            </FormField>
            <FormField id="statement-to" label="To">
              {(controlProps) => <Input {...controlProps} type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />}
            </FormField>
          </div>
          <p className="text-sm text-muted-foreground">Up to 5,000 transactions. Dates are in Lagos time.</p>
          <PendingButton type="submit" size="lg" pending={download.isPending} pendingLabel="Preparing statement…">
            Download CSV
          </PendingButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
