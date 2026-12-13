"use client";

import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { useId, type Ref } from "react";
import { cn } from "@/lib/utils";

type SegmentedOption = { value: string; label: string };

type SegmentedControlProps = {
  /** Label for the group, such as "Select Identity Verification Method". */
  legend: string;
  /** Keeps the label for screen readers only, where the segments explain themselves, as with the dashboard's activity tabs. */
  hideLegend?: boolean;
  required?: boolean;
  options: readonly SegmentedOption[];
  value: string;
  onValueChange: (value: string) => void;
  /** Receives the first option, so a form can focus the group on a failed submit. */
  ref?: Ref<HTMLButtonElement>;
  className?: string;
};

/**
 * A choice of a few options drawn as joined segments, from the KYC frames. It
 * is a radio group underneath: arrow keys move between options and the chosen
 * one is announced as checked. The chosen segment is filled and bold, so the
 * choice does not rely on colour alone.
 */
export function SegmentedControl({ legend, hideLegend, required, options, value, onValueChange, ref, className }: SegmentedControlProps) {
  const legendId = useId();
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <span id={legendId} className={hideLegend ? "sr-only" : "text-sm font-medium text-label"}>
        {legend}
        {required ? (
          <span aria-hidden="true"> *</span>
        ) : null}
      </span>
      <RadioGroupPrimitive.Root
        aria-labelledby={legendId}
        aria-required={required || undefined}
        value={value}
        onValueChange={onValueChange}
        orientation="horizontal"
        className="flex w-fit max-w-full flex-wrap gap-1 rounded-lg bg-off-white p-1"
      >
        {options.map((option, index) => (
          <RadioGroupPrimitive.Item
            key={option.value}
            value={option.value}
            ref={index === 0 ? ref : undefined}
            className="min-h-9 rounded-md px-3 text-sm text-slate-600 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring data-[state=checked]:bg-gray-100 data-[state=checked]:font-medium data-[state=checked]:text-foreground"
          >
            {option.label}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
    </div>
  );
}
