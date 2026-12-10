import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type MoneyInputProps = Omit<ComponentProps<typeof Input>, "type" | "inputMode">;

/**
 * A naira amount typed as text, such as "850,000" or "1,500.50". The value
 * stays a string; convert it with parseNairaToKobo when submitting, so the
 * amount never passes through a float.
 */
export function MoneyInput({ className, ...props }: MoneyInputProps) {
  return (
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base text-muted-foreground">
        ₦
      </span>
      <Input type="text" inputMode="decimal" autoComplete="off" className={cn("pl-9", className)} {...props} />
    </div>
  );
}
