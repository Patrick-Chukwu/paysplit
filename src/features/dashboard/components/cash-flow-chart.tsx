import { formatKobo } from "@/lib/money";
import { bucketLabel } from "../salary-period";
import type { CashFlowBucket } from "../schemas";

const BAR_WIDTH = 28;
const SLOT_WIDTH = 64;
const PLOT_HEIGHT = 200;
const AXIS_WIDTH = 72;
const LABEL_HEIGHT = 28;

/**
 * The "Salary Allocation & Split Cash Flow" chart: money split to wallets
 * rises above the zero line, money sent to beneficiaries falls below it, one
 * pair of bars per period. Screen readers get the same numbers as a table,
 * since bars alone do not read well.
 */
export function CashFlowChart({ buckets, title }: { buckets: readonly CashFlowBucket[]; title: string }) {
  const largest = Math.max(1, ...buckets.flatMap((bucket) => [bucket.toWallets, bucket.toBeneficiaries]));
  const half = PLOT_HEIGHT / 2;
  const scale = (amount: number) => (amount / largest) * (half - 8);
  const width = AXIS_WIDTH + buckets.length * SLOT_WIDTH;

  return (
    <figure className="flex flex-col gap-2">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${PLOT_HEIGHT + LABEL_HEIGHT}`}
          className="h-64 min-w-[36rem] w-full"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          {[0, half, PLOT_HEIGHT].map((y) => (
            <line
              key={y}
              x1={AXIS_WIDTH}
              x2={width}
              y1={y + 0.5}
              y2={y + 0.5}
              className={y === half ? "stroke-gray-700" : "stroke-gray-150"}
              strokeDasharray={y === half ? "6 4" : undefined}
            />
          ))}
          <text x={AXIS_WIDTH - 8} y={12} textAnchor="end" className="fill-gray-700 text-[11px]">
            {formatKobo(largest === 1 ? 0 : largest)}
          </text>
          <text x={AXIS_WIDTH - 8} y={half + 4} textAnchor="end" className="fill-gray-700 text-[11px]">
            ₦0
          </text>
          <text x={AXIS_WIDTH - 8} y={PLOT_HEIGHT - 2} textAnchor="end" className="fill-gray-700 text-[11px]">
            {largest === 1 ? "₦0" : `-${formatKobo(largest)}`}
          </text>
          {buckets.map((bucket, index) => {
            const centre = AXIS_WIDTH + index * SLOT_WIDTH + SLOT_WIDTH / 2;
            const up = scale(bucket.toWallets);
            const down = scale(bucket.toBeneficiaries);
            return (
              <g key={bucket.period}>
                {up > 0 ? <rect x={centre - BAR_WIDTH / 2} y={half - up} width={BAR_WIDTH} height={up} rx={6} className="fill-primary" /> : null}
                {down > 0 ? <rect x={centre - BAR_WIDTH / 2} y={half} width={BAR_WIDTH} height={down} rx={6} className="fill-black" /> : null}
                <text x={centre} y={PLOT_HEIGHT + 20} textAnchor="middle" className="fill-gray-800 text-[12px]">
                  {bucketLabel(bucket.period)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">Split to wallets</th>
            <th scope="col">Sent to beneficiaries</th>
            <th scope="col">Salary received</th>
          </tr>
        </thead>
        <tbody>
          {buckets.map((bucket) => (
            <tr key={bucket.period}>
              <th scope="row">{bucketLabel(bucket.period)}</th>
              <td>{formatKobo(bucket.toWallets)}</td>
              <td>{formatKobo(bucket.toBeneficiaries)}</td>
              <td>{formatKobo(bucket.inflow)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
