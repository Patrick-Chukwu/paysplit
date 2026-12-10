import { formatKobo } from "@/lib/money";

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
  remainingPercent: number;
}) {
  const share = (amount: number) => (baseline > 0 ? Math.min(1, amount / baseline) : 0);
  const walletsLength = share(toWallets) * CIRCUMFERENCE;
  const beneficiariesLength = share(toBeneficiaries) * CIRCUMFERENCE;
  const label = `Of ${formatKobo(baseline)}, ${formatKobo(toWallets)} goes to wallets, ${formatKobo(toBeneficiaries)} to beneficiaries, and ${formatKobo(remaining)} remains.`;

  return (
    <div className="relative mx-auto size-56">
      <svg viewBox="0 0 200 200" role="img" aria-label={label} className="size-full -rotate-90">
        <circle cx="100" cy="100" r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-gray-150" />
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
        <span className="text-xs font-medium text-foreground">Salary remaining</span>
        <span className="text-xl font-semibold text-foreground tabular-nums">{formatKobo(remaining)}</span>
        <span className="text-xs text-muted-foreground">{remainingPercent}% left</span>
      </div>
    </div>
  );
}
