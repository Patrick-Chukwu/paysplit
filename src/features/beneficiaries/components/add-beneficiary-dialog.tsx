"use client";

import { useQueryClient } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useCanTransact } from "@/features/kyc/hooks";
import { queryKeys } from "@/lib/query-keys";
import { BeneficiaryForm } from "./beneficiary-form";

/**
 * The "Add beneficiary" button and form. The API requires verification
 * before adding beneficiaries, so until then the button is disabled with the
 * reason and the next step.
 */
export function AddBeneficiaryDialog() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const permission = useCanTransact();
  const reasonId = useId();

  if (!permission.canTransact) {
    return (
      <div className="flex flex-col items-end gap-1">
        <Button size="lg" disabled aria-describedby={permission.reason ? reasonId : undefined}>
          <PlusIcon aria-hidden="true" />
          Add beneficiary
        </Button>
        {permission.reason ? (
          <p id={reasonId} className="max-w-xs text-right text-sm text-muted-foreground">
            {permission.reason}{" "}
            {permission.nextStep ? (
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
        <Button size="lg">
          <PlusIcon aria-hidden="true" />
          Add beneficiary
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-semibold">Add recipient or beneficiary</DialogTitle>
          <DialogDescription className="text-center">We&apos;ll look up the account name so you can check it before saving.</DialogDescription>
        </DialogHeader>
        {open ? (
          <BeneficiaryForm
            onSaved={(beneficiary, intent) => {
              void queryClient.invalidateQueries({ queryKey: queryKeys.beneficiaries.all });
              void queryClient.invalidateQueries({ queryKey: queryKeys.setup.all });
              setOpen(false);
              toast.success(`${beneficiary.accountName} added.`);
              if (intent === "save-and-rule") {
                router.push(`/split-rules/new?${new URLSearchParams({ beneficiaryId: beneficiary.id })}`);
              }
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
