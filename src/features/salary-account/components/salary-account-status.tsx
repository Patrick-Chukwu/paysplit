"use client";

import Link from "next/link";
import { useVerificationState } from "@/features/kyc/hooks";
import { salaryAccountState, type SalaryAccount } from "../schemas";

const linkClass = "rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring";

/**
 * Why there is no account number to show yet, and the next step when there
 * is one. Renders nothing for an active account, whose details the caller
 * lays out itself.
 */
export function SalaryAccountStatus({ account }: { account: SalaryAccount }) {
  const verification = useVerificationState();
  switch (salaryAccountState(account)) {
    case "active":
      return null;
    case "pending":
      return (
        <p className="text-sm text-foreground">
          <span className="font-medium">Setting up your account number.</span> This usually takes a few minutes; we&apos;ll notify you when it&apos;s ready.
        </p>
      );
    case "failed":
      return (
        <p className="text-sm text-foreground">
          <span className="font-medium">We could not set up your account number.</span>{" "}
          {account.actionRequired === "add_bvn_or_nin"
            ? "Add your BVN or NIN to finish setting it up."
            : "Our team has been notified and will be in touch."}
        </p>
      );
    case "closed":
      return <p className="text-sm text-foreground">This salary account is closed. Contact support if you need it reopened.</p>;
    default:
      return (
        <p className="text-sm text-foreground">
          You&apos;ll get a dedicated account number once your identity is verified.{" "}
          {verification !== "approved" ? (
            <Link href="/onboarding" className={linkClass}>
              Verify your identity
            </Link>
          ) : null}
        </p>
      );
  }
}
