"use client";

import { ChevronRightIcon, WalletIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useWallets } from "@/features/wallets/hooks";
import { Amount } from "../balance-mask";
import { cn } from "@/lib/utils";

const SHOWN_WALLETS = 3;

/** The three wallets with the highest balances, tinted with each wallet's accent colour. */
export function WalletsCard() {
  const wallets = useWallets();
  return (
    <section aria-labelledby="wallets-card-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-off-white p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="wallets-card-title" className="text-lg text-foreground">
          Wallets
        </h2>
        <Link href="/destinations" aria-label="All wallets" className="flex size-8 items-center justify-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring">
          <ChevronRightIcon aria-hidden="true" className="size-5" />
        </Link>
      </div>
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
            <p className="text-xl text-foreground">No wallet yet</p>
            <p className="max-w-56 text-base text-foreground">You have no wallet to display yet. Create a wallet</p>
            <Link href="/destinations" className={cn(buttonVariants({ size: "md" }), "mt-1")}>
              Create Wallet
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
                    <span className="text-lg font-medium text-foreground tabular-nums">
                      <Amount kobo={wallet.balance} />
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        )}
      </QueryState>
    </section>
  );
}
