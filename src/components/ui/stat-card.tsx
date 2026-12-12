import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type StatCardProps = {
  title: string;
  /** Makes the title a link, shown with a chevron as in the designs. */
  href?: string;
  children: ReactNode;
  className?: string;
};

/** The light blue summary card used across the dashboard and detail pages. */
export function StatCard({ title, href, children, className }: StatCardProps) {
  return (
    <section
      aria-label={title}
      className={cn("flex flex-col justify-between gap-4 rounded-2xl md:min-h-41 bg-linear-to-b from-blue-50 to-blue-25 p-5", className)}
    >
      {href ? (
        <Link
          href={href}
          className="flex items-center justify-between gap-2 rounded-sm text-base text-foreground outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
        >
          <h2>{title}</h2>
          <ChevronRightIcon aria-hidden="true" className="size-5 shrink-0" />
        </Link>
      ) : (
        <h2 className="text-base text-foreground">{title}</h2>
      )}
      {children}
    </section>
  );
}

/** The large figure in a StatCard. */
export function StatValue({ children }: { children: ReactNode }) {
  return <p className="text-4xl font-semibold tracking-tight text-foreground tabular-nums">{children}</p>;
}
