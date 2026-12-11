import type { SplitRule } from "../schemas";

/** "Fixed amount" or "Percentage", as the rule list and detail label a rule's method. */
export function MethodBadge({ method }: { method: SplitRule["method"] }) {
  return (
    <span className="inline-flex items-center rounded-md border border-border bg-muted px-2 py-0.5 text-xs text-foreground">
      {method === "fixed" ? "Fixed amount" : "Percentage"}
    </span>
  );
}

/** Marks a paused rule in words, since a dimmed row alone would rely on colour. */
export function PausedBadge() {
  return <span className="inline-flex items-center rounded-md border border-warning/50 bg-warning/10 px-2 py-0.5 text-xs text-foreground">Paused</span>;
}
