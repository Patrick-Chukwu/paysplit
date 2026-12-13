import { cn } from "@/lib/utils";

/**
 * The PaySplit mark on its own, drawn in the current text colour. It is
 * decorative, so it is hidden from assistive technology.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7 shrink-0", className)}>
      <rect x="4" y="4" width="24" height="24" rx="8" fill="currentColor" />
      <path d="M6.5 25.5 25.5 6.5" className="stroke-white" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M3 29 7 25M25 7 29 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** The PaySplit mark and wordmark. The mark is decorative; the wordmark carries the name. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-base font-medium text-foreground", className)}>
      <LogoMark className="text-primary" />
      Paysplit
    </span>
  );
}
