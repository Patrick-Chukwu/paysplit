"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { formatKobo } from "@/lib/money";
import { useBalanceMask, useMaskedFormat } from "../balance-mask";
import { bucketLabel } from "../salary-period";
import type { CashFlowBucket } from "../schemas";

// Plot units: each month is 100 wide; the zero line sits halfway up a 200-high plot.
const SLOT = 100;
const HALF = 100;
const BAR_WIDTH = 64;
const HEADROOM = 0.9;
/** Grid lines above and below zero, at thirds of the largest amount. */
const GRID_STEPS = [3, 2, 1, 0, -1, -2, -3];

type CashFlowChartProps = {
  buckets: readonly CashFlowBucket[];
  title: string;
};

/**
 * The "Salary Allocation & Split Cash Flow" chart: money split to wallets
 * rises above the zero line, money sent to beneficiaries falls below it. Each
 * month is a button: hovering or focusing it shows its tooltip, and the arrow
 * keys move between months. Screen readers also get the numbers as a table.
 */
export function CashFlowChart({ buckets, title }: CashFlowChartProps) {
  const format = useMaskedFormat();
  const { hidden } = useBalanceMask();
  // What screen readers hear: the amount, or "hidden" rather than a row of dots.
  const spoken = (kobo: number) => (hidden ? "hidden" : formatKobo(kobo));
  const count = buckets.length;
  const largest = Math.max(0, ...buckets.flatMap((bucket) => [bucket.toWallets, bucket.toBeneficiaries]));
  const scale = (amount: number) => (largest > 0 ? (amount / largest) * HALF * HEADROOM : 0);
  // The month that holds the tab stop and is drawn solid; the latest by default, as in the design.
  const [selected, setSelected] = useState(Math.max(0, count - 1));
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const active = Math.min(selected, count - 1);
  const activeBucket = buckets[active];

  function moveTo(index: number) {
    const next = Math.max(0, Math.min(count - 1, index));
    setSelected(next);
    setTooltipOpen(true);
    buttons.current[next]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const moves: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1 };
    if (event.key in moves) {
      event.preventDefault();
      moveTo(moves[event.key] ?? index);
    } else if (event.key === "Escape") {
      setTooltipOpen(false);
    }
  }

  // Axis labels in whole naira, so thirds of the largest amount do not show kobo.
  const tick = (step: number) => (largest > 0 ? Math.round((largest * Math.abs(step)) / 3 / 100) * 100 : 0);
  // Keep the tooltip inside the plot: it sits right of the month, or left of it near the end.
  const flip = active >= count - 2;

  return (
    <figure className="flex flex-col gap-2">
      <div className="overflow-x-auto">
        <div className="flex" style={{ minWidth: `${count * 4 + 4.5}rem` }}>
          <div aria-hidden="true" className="relative h-72 w-18 shrink-0 text-[11px] text-gray-700">
            {GRID_STEPS.map((step) => (
              <span key={step} className="absolute right-2 -translate-y-1/2 tabular-nums" style={{ top: `${50 - (step / 3) * 50 * HEADROOM}%` }}>
                {step < 0 && tick(step) > 0 ? "-" : ""}
                {format(tick(step))}
              </span>
            ))}
          </div>
          <div className="flex flex-1 flex-col">
            <div className="relative h-72">
              <svg viewBox={`0 0 ${count * SLOT} ${HALF * 2}`} preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
                <defs>
                  <linearGradient id="cash-flow-up" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" className="[stop-color:var(--color-blue-100)]" />
                    <stop offset="100%" className="[stop-color:var(--color-blue-100)]" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="cash-flow-down" x1="0" x2="0" y1="1" y2="0">
                    <stop offset="0%" className="[stop-color:var(--color-gray-100)]" />
                    <stop offset="100%" className="[stop-color:var(--color-gray-100)]" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {GRID_STEPS.map((step) => (
                  <line
                    key={step}
                    x1={0}
                    x2={count * SLOT}
                    y1={HALF - (step / 3) * HALF * HEADROOM}
                    y2={HALF - (step / 3) * HALF * HEADROOM}
                    vectorEffect="non-scaling-stroke"
                    className={step === 0 ? "stroke-gray-700" : "stroke-gray-100"}
                    strokeDasharray={step === 0 ? "6 4" : undefined}
                  />
                ))}
                {buckets.map((bucket, index) => {
                  const left = index * SLOT;
                  const x = left + (SLOT - BAR_WIDTH) / 2;
                  const up = scale(bucket.toWallets);
                  const down = scale(bucket.toBeneficiaries);
                  const solid = index === active;
                  return (
                    <g key={bucket.period}>
                      <line
                        x1={left + SLOT}
                        x2={left + SLOT}
                        y1={0}
                        y2={HALF * 2}
                        vectorEffect="non-scaling-stroke"
                        className={solid ? "stroke-gray-700" : "stroke-gray-150"}
                        strokeDasharray="5 5"
                      />
                      {up > 0 ? (
                        <>
                          <rect x={x} y={HALF - up} width={BAR_WIDTH} height={up} className={solid ? "fill-primary" : "fill-[url(#cash-flow-up)]"} />
                          {solid ? null : <line x1={x} x2={x + BAR_WIDTH} y1={HALF - up} y2={HALF - up} vectorEffect="non-scaling-stroke" strokeWidth={2} className="stroke-primary" />}
                        </>
                      ) : null}
                      {down > 0 ? (
                        <>
                          <rect x={x} y={HALF} width={BAR_WIDTH} height={down} className={solid ? "fill-black" : "fill-[url(#cash-flow-down)]"} />
                          {solid ? null : <line x1={x} x2={x + BAR_WIDTH} y1={HALF + down} y2={HALF + down} vectorEffect="non-scaling-stroke" strokeWidth={2} className="stroke-black" />}
                        </>
                      ) : null}
                    </g>
                  );
                })}
              </svg>

              <div
                role="group"
                aria-label={`${title}, by month. Use the left and right arrow keys to move between months.`}
                className="absolute inset-0 grid"
                style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
                onMouseLeave={() => setTooltipOpen(false)}
              >
                {buckets.map((bucket, index) => (
                  <button
                    key={bucket.period}
                    ref={(element) => {
                      buttons.current[index] = element;
                    }}
                    type="button"
                    tabIndex={index === active ? 0 : -1}
                    aria-label={`${bucketLabel(bucket.period)}: ${spoken(bucket.toWallets)} to wallets, ${spoken(bucket.toBeneficiaries)} to beneficiaries`}
                    onMouseEnter={() => {
                      setSelected(index);
                      setTooltipOpen(true);
                    }}
                    onFocus={() => {
                      setSelected(index);
                      setTooltipOpen(true);
                    }}
                    onBlur={() => setTooltipOpen(false)}
                    onKeyDown={(event) => handleKeyDown(event, index)}
                    className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
                  />
                ))}
              </div>

              {tooltipOpen && activeBucket ? (
                <div
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute top-1/4 z-10 flex w-max flex-col gap-2 rounded-xl border border-border bg-card p-3 text-xs shadow-sm",
                    flip ? "-translate-x-[calc(100%+0.5rem)]" : "translate-x-2",
                  )}
                  style={{ left: `${((active + 1) / count) * 100}%` }}
                >
                  <span className="text-muted-foreground">{bucketLabel(activeBucket.period)}</span>
                  <span className="flex items-center gap-2 text-sm font-medium text-foreground tabular-nums">
                    <span className="size-2 rounded-full bg-primary" />+{format(activeBucket.toWallets)}
                  </span>
                  <span className="flex items-center gap-2 text-sm font-medium text-foreground tabular-nums">
                    <span className="size-2 rounded-full bg-black" />-{format(activeBucket.toBeneficiaries)}
                  </span>
                </div>
              ) : null}
            </div>
            <div aria-hidden="true" className="grid pt-3 text-center text-sm text-gray-800" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
              {buckets.map((bucket) => (
                <span key={bucket.period}>{bucketLabel(bucket.period)}</span>
              ))}
            </div>
          </div>
        </div>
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
              <td>{spoken(bucket.toWallets)}</td>
              <td>{spoken(bucket.toBeneficiaries)}</td>
              <td>{spoken(bucket.inflow)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
