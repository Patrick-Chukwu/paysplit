import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

/** The round back button from the designs. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
    >
      <ArrowLeftIcon aria-hidden="true" className="size-5" />
    </Link>
  );
}
