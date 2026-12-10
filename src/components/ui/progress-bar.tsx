import { cn } from "@/lib/utils";

type ProgressBarProps = {
  /** 0 to 100; values outside are clamped. */
  value: number;
  label: string;
  /** Read out instead of the bare percentage, such as "30% of ₦1,500,000". */
  valueText?: string;
  className?: string;
};

/** A labelled progress bar, such as progress towards a wallet target. */
export function ProgressBar({ value, label, valueText, className }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      aria-valuetext={valueText}
      className={cn("h-3 w-full overflow-hidden rounded-full bg-gray-100", className)}
    >
      <div className="h-full rounded-full bg-foreground transition-[width]" style={{ width: `${clamped}%` }} />
    </div>
  );
}
