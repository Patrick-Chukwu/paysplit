import { Loader2Icon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";

type PendingButtonProps = ComponentProps<typeof Button> & {
  pending: boolean;
  /** Shown in place of the label while pending, such as "Signing in…". */
  pendingLabel: ReactNode;
};

/** A button that is disabled and shows a spinner with progress text while its action runs. */
export function PendingButton({ pending, pendingLabel, children, disabled, ...props }: PendingButtonProps) {
  return (
    <Button disabled={disabled || pending} aria-busy={pending || undefined} {...props}>
      {pending ? (
        <>
          <Loader2Icon aria-hidden="true" className="animate-spin" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
