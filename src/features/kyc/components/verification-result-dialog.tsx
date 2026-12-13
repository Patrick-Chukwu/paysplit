"use client";

import { CheckIcon, HourglassIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { StatusBurst } from "@/components/ui/status-burst";
import { VERIFICATION_COPY } from "../verification";

export type VerificationResult = "approved" | "pending_review";

/*
 * There is no setup checklist page yet; the checklist is a modal on the
 * dashboard, so "Continue to Setup Checklist" goes there.
 */
const SETUP_CHECKLIST_PATH = "/dashboard";

type VerificationResultDialogProps = {
  result: VerificationResult | null;
  /** The identity method from /kyc/status, such as "bvn", which the approved copy names. */
  method: string | null;
  onOpenChange: (open: boolean) => void;
};

function approvedCopy(method: string | null): string {
  if (method === "bvn" || method === "nin") {
    return `Your ${method.toUpperCase()} and liveness check have been authenticated by the provider.`;
  }
  return "Your ID document and liveness check have been authenticated by the provider.";
}

/**
 * Shown after the selfie is checked: "Identity Approved" once /kyc/status
 * says approved, or "Verification in review" when a person still has to
 * look at it.
 */
export function VerificationResultDialog({ result, method, onOpenChange }: VerificationResultDialogProps) {
  const approved = result === "approved";
  return (
    <Dialog open={result !== null} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} aria-modal="true" className="max-w-[calc(100%-2rem)] gap-0 overflow-hidden rounded-2xl p-0 ring-0 sm:max-w-104">
        <StatusBurst className="h-60">{approved ? <CheckIcon strokeWidth={3.5} /> : <HourglassIcon strokeWidth={2.5} />}</StatusBurst>
        <div className="flex flex-col gap-2 px-6 pb-6 text-center">
          <DialogTitle className="text-2xl font-normal text-foreground">{approved ? "Identity Approved" : "Verification in review"}</DialogTitle>
          <DialogDescription className="text-base text-slate-600">
            {approved ? approvedCopy(method) : VERIFICATION_COPY.pending_review.description}
          </DialogDescription>
        </div>
        <div className="border-t border-slate-200 p-6">
          <Button asChild size="lg" className="w-full">
            <Link href={approved ? SETUP_CHECKLIST_PATH : "/dashboard"}>{approved ? "Continue to Setup Checklist" : "Go to Dashboard"}</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
