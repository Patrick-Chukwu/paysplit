import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A large round badge on a burst of light rays, as on the welcome and
 * "Identity Approved" modals. Decorative: the heading beside it says what
 * happened.
 */
export function StatusBurst({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative flex h-72 w-full items-center justify-center", className)}>
      <div className="absolute size-75 bg-burst" />
      <div className="relative flex size-36 items-center justify-center rounded-full bg-linear-to-b from-black to-blue-500 text-white [&_svg]:size-18">
        {children}
      </div>
    </div>
  );
}
