"use client";

import { ChevronRightIcon, WalletIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useWallets } from "@/features/wallets/hooks";
import { formatKobo } from "@/lib/money";
import { cn } from "@/lib/utils";

const SHOWN_WALLETS = 3;

/** The three wallets with the highest balances, tinted with each wallet's accent colour. */
export function WalletsCard() {
  const wallets = useWallets();
  return (
    <section aria-labelledby="wallets-card-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-off-white p-5">
      <Link href="/destinations" className="flex items-center justify-between gap-2 rounded-sm outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
        <h2 id="wallets-card-title" className="text-base text-foreground">
          Wallets
        </h2>
        <ChevronRightIcon aria-hidden="true" className="size-5" />
      </Link>
      <QueryState
        query={wallets}
        loading={
          <div className="flex flex-col gap-2">
            {Array.from({ length: SHOWN_WALLETS }, (_, index) => (
              <Skeleton key={index} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        }
        isEmpty={(data) => data.length === 0}
        empty={
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <p className="text-base font-medium text-foreground">No wallet yet</p>
            <p className="text-sm text-muted-foreground">Create a wallet to start setting money aside.</p>
            <Link href="/destinations" className={cn(buttonVariants(), "mt-2")}>
              Create wallet
            </Link>
          </div>
        }
        errorMessage="We could not load your wallets."
      >
        {(data) => (
          <ul className="flex flex-col gap-2">
            {[...data]
              .sort((a, b) => b.balance - a.balance)
              .slice(0, SHOWN_WALLETS)
              .map((wallet) => (
                <li key={wallet.id}>
                  <Link
                    href={`/destinations/wallets/${wallet.id}`}
                    className="flex items-center gap-3 rounded-xl p-3 outline-none hover:brightness-95 focus-visible:ring-3 focus-visible:ring-ring"
                    style={{ backgroundColor: `${wallet.accentHex}1a` }}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg text-white" style={{ backgroundColor: wallet.accentHex }}>
                      <WalletIcon aria-hidden="true" className="size-5" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium text-foreground">{wallet.name}</span>
                      <span className="text-xs text-muted-foreground">{wallet.category.name}</span>
                    </span>
                    <span className="text-base font-semibold text-foreground tabular-nums">{formatKobo(wallet.balance)}</span>
                  </Link>
                </li>
              ))}
          </ul>
        )}
      </QueryState>
    </section>
  );
}
