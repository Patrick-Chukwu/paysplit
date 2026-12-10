"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const CONFIRMATION_MS = 2000;

type CopyButtonProps = {
  value: string;
  /** What is copied, for the button's name: "Copy account number". */
  label: string;
  className?: string;
};

/**
 * Copies a value to the clipboard and says "Copied" in a polite live region,
 * so screen reader users hear that it worked. If the clipboard is blocked it
 * says so instead.
 */
export function CopyButton({ value, label, className }: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), CONFIRMATION_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={copy}
        aria-label={label}
        className={cn(
          "flex size-9 items-center justify-center rounded-lg text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring",
          className,
        )}
      >
        {status === "copied" ? <CheckIcon aria-hidden="true" className="size-4" /> : <CopyIcon aria-hidden="true" className="size-4" />}
      </button>
      <span role="status" aria-live="polite" className="text-xs text-muted-foreground">
        {status === "copied" ? "Copied" : status === "failed" ? "Could not copy. Select the number and copy it instead." : ""}
      </span>
    </span>
  );
}
