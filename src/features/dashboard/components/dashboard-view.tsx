"use client";

import { useSearchParams } from "next/navigation";
import { VerificationBanner } from "@/features/kyc/components/verification-banner";
import { useVerificationState } from "@/features/kyc/hooks";
import { cashFlowDates, parseCashFlowRange } from "../salary-period";
import { CashFlowCard } from "./cash-flow-card";
import { DashboardHero } from "./dashboard-hero";
import { PartitionCard } from "./partition-card";
import { SalaryAccountCard } from "./salary-account-card";
import { NextSplitRunCard, SplitAllocationCard, WalletsTotalCard } from "./summary-cards";
import { WalletsCard } from "./wallets-card";

/**
 * The dashboard. Every card runs its own query with its own loading, empty
 * and error states, so one failing endpoint leaves the rest of the page usable.
 */
export function DashboardView() {
  const searchParams = useSearchParams();
  const range = parseCashFlowRange(searchParams.get("cashflow"));
  const dates = cashFlowDates(range, new Date());
  const verification = useVerificationState();

  return (
    <div className="flex flex-col gap-6">
      <DashboardHero />
      {verification && verification !== "approved" ? <VerificationBanner state={verification} /> : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,1fr))]">
        <SalaryAccountCard cashFlowRange={dates} />
        <SplitAllocationCard />
        <WalletsTotalCard />
        <NextSplitRunCard />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <CashFlowCard range={range} dates={dates} />
        <PartitionCard />
      </div>
      <WalletsCard />
    </div>
  );
}
