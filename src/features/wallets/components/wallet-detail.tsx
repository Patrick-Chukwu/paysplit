"use client";

import { ArrowLeftIcon, RotateCcwIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatValue } from "@/components/ui/stat-card";
import { formatKobo } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useWallet } from "../hooks";
import type { WalletDetail as WalletDetailData } from "../schemas";
import { DeleteWalletDialog } from "./delete-wallet-dialog";
import { EditWalletDialog } from "./edit-wallet-dialog";
import { MoveFundsDialog } from "./move-funds-dialog";
import { WalletProgress } from "./wallet-progress";

/**
 * The rule that splits into this wallet. Only "is there one" is known: the
 * contents of `linkedRule` have not been sampled yet, so an existing rule
 * links to the rules page rather than showing its method and value.
 */
function LinkedRule({ wallet }: { wallet: WalletDetailData }) {
  return (
    <section aria-labelledby="linked-rule-title" className="flex flex-col gap-3">
      <h2 id="linked-rule-title" className="text-base text-foreground md:px-3">
        Linked Rule
      </h2>
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        {wallet.linkedRule === null ? (
          <>
            <p className="text-sm text-foreground">No split rule sends money to this wallet yet.</p>
            <Link
              href={`/split-rules/new?${new URLSearchParams({ walletId: wallet.id })}`}
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "border-primary text-primary")}
            >
              Create split rule
            </Link>
          </>
        ) : (
          <>
            <p className="text-sm text-foreground">A split rule sends part of your salary to this wallet.</p>
            <Link href="/split-rules" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "border-primary text-primary")}>
              <RotateCcwIcon aria-hidden="true" />
              Reconfigure Rule
            </Link>
          </>
        )}
      </div>
    </section>
  );
}

function Detail({ wallet }: { wallet: WalletDetailData }) {
  return (
    <div className="flex flex-col gap-6">
      {/* On desktop the frame keeps the section title and breadcrumb above the wallet panel; mobile goes straight to the wallet. */}
      <div className="hidden md:block">
        <PageHeader
          title="Destinations"
          titleAs="p"
          breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Destinations", href: "/destinations" }, { label: wallet.name }]}
        />
      </div>
      <div className="flex flex-col gap-6 md:rounded-3xl md:border md:border-border md:bg-card md:p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/destinations?tab=wallets"
            aria-label="Back to wallets"
            className="flex size-11 items-center justify-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
          >
            <ArrowLeftIcon aria-hidden="true" className="size-5" />
          </Link>
          <div>
            <h1 className="text-xl font-semibold text-foreground md:text-lg md:font-normal">{wallet.name}</h1>
            <p className="text-sm text-muted-foreground">{wallet.category.name}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <EditWalletDialog wallet={wallet} />
          <MoveFundsDialog wallet={wallet} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Available Balance">
          <StatValue>{formatKobo(wallet.stats.availableBalance)}</StatValue>
          <p className="text-sm text-muted-foreground">Available in wallet</p>
        </StatCard>
        <StatCard title="Total Allocated">
          <StatValue>{formatKobo(wallet.stats.totalAllocated)}</StatValue>
          <p className="text-sm text-muted-foreground">Cumulative salary split</p>
        </StatCard>
        <StatCard title="Total Moved back">
          <StatValue>{formatKobo(wallet.stats.totalMovedBack)}</StatValue>
          <p className="text-sm text-muted-foreground">Transferred to main salary</p>
        </StatCard>
        <StatCard title="Goal Progress Target">
          <WalletProgress wallet={wallet} />
        </StatCard>
      </div>

      <LinkedRule wallet={wallet} />

      <div className="flex justify-end border-t border-border pt-6">
        <DeleteWalletDialog wallet={wallet} />
      </div>
      </div>
    </div>
  );
}

export function WalletDetail({ id }: { id: string }) {
  const wallet = useWallet(id);
  return (
    <QueryState
      query={wallet}
      loading={
        <div className="flex flex-col gap-6">
          <Skeleton className="h-12 w-72" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-36 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      }
      errorMessage="We could not load this wallet. It may have been deleted."
    >
      {(data) => <Detail wallet={data} />}
    </QueryState>
  );
}
