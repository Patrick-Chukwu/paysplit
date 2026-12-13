"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SetupChecklistModal } from "@/features/setup/components/setup-checklist-modal";
import { BalanceMaskProvider } from "../balance-mask";
import { cashFlowDates, parseCashFlowRange } from "../salary-period";
import { CashFlowCard } from "./cash-flow-card";
import { DashboardHero } from "./dashboard-hero";
import { OnboardingBanner } from "./onboarding-banner";
import { PartitionCard } from "./partition-card";
import { RecentActivityCard } from "./recent-activity-card";
import { SalaryAccountCard } from "./salary-account-card";
import { NextSplitRunCard, SplitAllocationCard, WalletsTotalCard } from "./summary-cards";
import { WalletsCard } from "./wallets-card";

/**
 * The dashboard. Every card runs its own query with its own loading, empty
 * and error states, so one failing endpoint leaves the rest of the page
 * usable. The eye toggle hides every amount on it. ?setup=1 opens the setup
 * checklist over it.
 */
export function DashboardView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const range = parseCashFlowRange(searchParams.get("cashflow"));
  const dates = cashFlowDates(range, new Date());

  function closeSetup() {
    const params = new URLSearchParams(searchParams);
    params.delete("setup");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <BalanceMaskProvider>
      <div className="flex flex-col gap-6">
        <DashboardHero />
        <OnboardingBanner />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,1fr))]">
          <SalaryAccountCard />
          <SplitAllocationCard />
          <WalletsTotalCard />
          <NextSplitRunCard />
        </div>
        {/* On desktop the frames group the chart, partition, activity and wallets in one outlined panel. */}
        <div className="grid items-start gap-4 md:rounded-3xl md:border md:border-border md:bg-card md:p-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <CashFlowCard range={range} dates={dates} />
          <PartitionCard />
          <RecentActivityCard />
          <WalletsCard />
        </div>
        <SetupChecklistModal open={searchParams.get("setup") === "1"} onClose={closeSetup} />
      </div>
    </BalanceMaskProvider>
  );
}
