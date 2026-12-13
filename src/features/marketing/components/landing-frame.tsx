import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The dark frame from the landing design, with its blue glow rising from the
 * bottom left. The landing page and the auth modals' backdrop both sit in it.
 */
export function LandingFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn("relative flex min-h-dvh flex-col overflow-hidden bg-black text-white", className)}
      style={{ backgroundImage: "radial-gradient(ellipse 75% 65% at 0% 100%, var(--color-blue-850), transparent 75%)" }}
    >
      {children}
    </div>
  );
}
