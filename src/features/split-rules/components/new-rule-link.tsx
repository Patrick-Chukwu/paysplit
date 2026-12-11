"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCanTransact } from "@/features/kyc/hooks";

const textLinkClass = "rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring";

/**
 * "Add New Rule". The API needs verification before rules can be created, so
 * until then it is disabled with the reason and the next step.
 */
export function NewRuleLink({ align = "end" }: { align?: "start" | "end" }) {
  const permission = useCanTransact();
  const reasonId = useId();

  if (!permission.canTransact) {
    return (
      <div className={align === "end" ? "flex flex-col items-end gap-1" : "flex flex-col items-start gap-1"}>
        <Button size="lg" disabled aria-describedby={permission.reason ? reasonId : undefined}>
          <PlusIcon aria-hidden="true" />
          Add New Rule
        </Button>
        {permission.reason ? (
          <p id={reasonId} className={align === "end" ? "max-w-xs text-right text-sm text-muted-foreground" : "max-w-xs text-sm text-muted-foreground"}>
            {permission.reason}{" "}
            {permission.nextStep ? (
              <Link href={permission.nextStep.href} className={textLinkClass}>
                {permission.nextStep.label}
              </Link>
            ) : null}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <Link href="/split-rules/new" className={buttonVariants({ size: "lg" })}>
      <PlusIcon aria-hidden="true" />
      Add New Rule
    </Link>
  );
}
