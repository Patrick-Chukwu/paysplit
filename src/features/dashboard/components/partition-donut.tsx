import { formatKobo } from "@/lib/money";
import { Amount, useBalanceMask } from "../balance-mask";

const RADIUS = 80;
const STROKE = 14;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * The "Salary Partition" ring: wallets in blue, beneficiaries in black, and
 * the rest of the salary as the grey track. The remaining amount is in the
 * middle as text, and the ring has a text alternative for screen readers.
 */
export function PartitionDonut({
  baseline,
  toWallets,
  toBeneficiaries,
  remaining,
  remainingPercent,
}: {
  baseline: number;
  toWallets: number;
  toBeneficiaries: number;
  remaining: number;
  /** Null before a salary is set, shown as "-% Left". */
  remainingPercent: number | null;
}) {
  const { hidden } = useBalanceMask();
  const share = (amount: number) => (baseline > 0 ? Math.min(1, amount / baseline) : 0);
  const walletsLength = share(toWallets) * CIRCUMFERENCE;
  const beneficiariesLength = share(toBeneficiaries) * CIRCUMFERENCE;
  const label =
    baseline === 0
      ? "No salary set yet, so nothing is split."
      : hidden
        ? `Your salary partition. Amounts are hidden. ${remainingPercent}% of your salary remains.`
        : `Of ${formatKobo(baseline)}, ${formatKobo(toWallets)} goes to wallets, ${formatKobo(toBeneficiaries)} to beneficiaries, and ${formatKobo(remaining)} remains.`;

  return (
    <div className="relative mx-auto size-56">
      <svg viewBox="0 0 200 200" role="img" aria-label={label} className="size-full -rotate-90">
        <circle cx="100" cy="100" r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-gray-150" />
        <circle cx="100" cy="100" r={RADIUS - 22} fill="none" strokeWidth={1} strokeDasharray="4 4" className="stroke-gray-200" />
        {walletsLength > 0 ? (
          <circle
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            strokeWidth={STROKE}
            strokeDasharray={`${walletsLength} ${CIRCUMFERENCE}`}
            strokeLinecap="round"
            className="stroke-primary"
          />
        ) : null}
        {beneficiariesLength > 0 ? (
          <circle
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            strokeWidth={STROKE}
            strokeDasharray={`${beneficiariesLength} ${CIRCUMFERENCE}`}
            strokeDashoffset={-walletsLength}
            strokeLinecap="round"
            className="stroke-black"
          />
        ) : null}
      </svg>
      <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
        <span className="text-xs font-medium text-foreground">Salary Remaining</span>
        <span className="text-2xl font-semibold text-foreground tabular-nums">
          <Amount kobo={remaining} />
        </span>
        <span className="text-xs text-green-700">{remainingPercent === null ? "-" : remainingPercent}% Left</span>
      </div>
    </div>
  );
}
