import { CircleAlertIcon } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";

type FormAlertProps = {
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
  className?: string;
};

/**
 * An error about the whole form, such as wrong credentials. It is announced
 * when it appears, and can take focus so a failed submit lands the user on it.
 */
export function FormAlert({ children, ref, className }: FormAlertProps) {
  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className={cn(
        "flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring",
        className,
      )}
    >
      <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div>{children}</div>
    </div>
  );
}
