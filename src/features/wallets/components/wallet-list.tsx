"use client";

import { ArrowRightIcon, WalletIcon } from "lucide-react";
import Link from "next/link";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { useWallets } from "../hooks";
import { CreateWalletDialog } from "./create-wallet-dialog";
import { WalletProgress } from "./wallet-progress";

/** The wallet cards on the Destinations page, tinted with each wallet's accent colour as in the design. */
export function WalletList() {
  const wallets = useWallets();
  return (
    <QueryState
      query={wallets}
      loading={
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-60 rounded-2xl" />
          ))}
        </div>
      }
      isEmpty={(data) => data.length === 0}
      empty={
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <WalletIcon aria-hidden="true" className="size-8 text-muted-foreground" />
          <h3 className="text-lg font-medium text-foreground">No wallets yet</h3>
          <p className="max-w-sm text-sm text-muted-foreground">Wallets keep money aside for savings, bills and goals. Create one to start splitting into it.</p>
          <CreateWalletDialog />
        </div>
      }
      errorMessage="We could not load your wallets."
    >
      {(data) => (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((wallet) => (
            <li key={wallet.id}>
              <article
                aria-labelledby={`wallet-${wallet.id}-name`}
                className="flex h-full flex-col gap-5 rounded-2xl border border-border p-5"
                style={{ backgroundImage: `linear-gradient(to bottom, ${wallet.accentHex}1f, transparent)` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: wallet.accentHex }}>
                      <WalletIcon aria-hidden="true" className="size-6" />
                    </span>
                    <div className="flex flex-col">
                      <h3 id={`wallet-${wallet.id}-name`} className="text-base font-medium text-foreground">
                        {wallet.name}
                      </h3>
                      <p className="text-sm text-muted-foreground">{wallet.category.name}</p>
                    </div>
                  </div>
                  <p className="text-2xl font-semibold text-foreground tabular-nums">
                    <span className="sr-only">Balance </span>
                    {formatKobo(wallet.balance)}
                  </p>
                </div>
                <WalletProgress wallet={wallet} />
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-dashed border-border pt-4 text-sm">
                  <span className="text-muted-foreground">Created {formatDate(wallet.createdAt)}</span>
                  <Link
                    href={`/destinations/wallets/${wallet.id}`}
                    className="flex items-center gap-1 rounded-sm font-medium text-foreground outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    View wallet
                    <span className="sr-only">: {wallet.name}</span>
                    <ArrowRightIcon aria-hidden="true" className="size-4" />
                  </Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </QueryState>
  );
}
