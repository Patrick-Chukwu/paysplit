import { ProgressBar } from "@/components/ui/progress-bar";
import { formatKobo } from "@/lib/money";
import type { Wallet } from "../schemas";

/** Progress towards the wallet's target, or a note that it has none. */
export function WalletProgress({ wallet }: { wallet: Pick<Wallet, "name" | "targetAmount" | "progressPercent"> }) {
  if (wallet.targetAmount === null) {
    return <p className="text-sm text-muted-foreground">No target amount</p>;
  }
  const percent = wallet.progressPercent ?? 0;
  return (
    <div className="flex flex-col gap-2">
      <p className="flex justify-between gap-2 text-sm text-foreground">
        <span>Target: {formatKobo(wallet.targetAmount)}</span>
        <span className="font-semibold" aria-hidden="true">
          {percent}%
        </span>
      </p>
      <ProgressBar
        value={percent}
        label={`${wallet.name} progress to target`}
        valueText={`${percent}% of ${formatKobo(wallet.targetAmount)}`}
      />
    </div>
  );
}
