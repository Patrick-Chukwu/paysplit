"use client";

import { CircleCheckIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBeneficiaryCount } from "@/features/beneficiaries/hooks";
import { useCanTransact } from "@/features/kyc/hooks";
import { useWallets } from "@/features/wallets/hooks";
import { cn } from "@/lib/utils";
import { createSplitRule, updateSplitRule } from "../api";
import type { RuleStatus } from "../allocation";
import { useAllSplitRules, useRefreshAfterRuleChange, useSplitRulesSummary } from "../hooks";
import { toExistingRule, type SplitRule } from "../schemas";
import { SplitRuleForm } from "./split-rule-form";

const textLinkClass = "rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring";

function Panel({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-4 md:rounded-3xl md:border md:border-border md:bg-card md:p-4">{children}</div>;
}

function Blocked({ message, link }: { message: string; link: { href: string; label: string } | null }) {
  return (
    <Panel>
      <p className="text-sm text-foreground">
        {message}{" "}
        {link ? (
          <Link href={link.href} className={textLinkClass}>
            {link.label}
          </Link>
        ) : null}
      </p>
    </Panel>
  );
}

/** The success screen from the design, with Close back to the rules and Go Home. */
function Created({ status }: { status: RuleStatus }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  return (
    <Panel>
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <CircleCheckIcon aria-hidden="true" className="size-14 text-primary" />
        <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold text-foreground outline-none">
          Split rule created
        </h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          {status === "active"
            ? "It will run on your next payday, in priority order with your other rules."
            : "It is saved as paused. Resume it from the rule when you are ready."}
        </p>
        <div className="mt-2 grid w-full max-w-sm grid-cols-2 gap-3">
          <Link href="/split-rules" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "border-primary text-primary")}>
            Close
          </Link>
          <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>
            Go Home
          </Link>
        </div>
      </div>
    </Panel>
  );
}

type SplitRuleEditorProps = {
  /** The rule to edit; omit to create one. */
  editing?: SplitRule;
  /** Preselected from ?walletId= or ?beneficiaryId= when creating. */
  initialDestination?: { type: "wallet" | "beneficiary"; id: string };
};

/**
 * Loads what the split rule form needs (salary, every rule, wallets) and
 * saves through the API. Creating or changing rules needs verification, so
 * until then it shows why and where to go instead of the form.
 */
export function SplitRuleEditor({ editing, initialDestination }: SplitRuleEditorProps) {
  const router = useRouter();
  const permission = useCanTransact();
  const summary = useSplitRulesSummary();
  const rules = useAllSplitRules();
  const wallets = useWallets();
  const beneficiaryCount = useBeneficiaryCount();
  const refresh = useRefreshAfterRuleChange();
  const [created, setCreated] = useState<RuleStatus | null>(null);

  if (permission.isLoading || summary.isPending || rules.isPending || wallets.isPending) {
    return (
      <Panel>
        <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-5">
          <Skeleton className="h-[4.75rem] w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-[4.75rem] w-full" />
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
      </Panel>
    );
  }
  if (!permission.canTransact) {
    return <Blocked message={permission.reason ?? "You cannot change split rules right now."} link={permission.nextStep} />;
  }
  if (!summary.data || !rules.data || !wallets.data) {
    return (
      <Panel>
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm text-foreground">We could not load your salary, rules and wallets.</p>
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              void summary.refetch();
              void rules.refetch();
              void wallets.refetch();
            }}
          >
            Try again
          </Button>
        </div>
      </Panel>
    );
  }
  if (summary.data.baselineSalary === null) {
    return <Blocked message="Add your monthly salary first, so each rule can be checked against it." link={{ href: "/settings/salary-account", label: "Add salary details" }} />;
  }
  if (created) {
    return <Created status={created} />;
  }

  // The shape of a beneficiary has not been sampled yet, so beneficiaries cannot be listed as options.
  // A rule being edited still offers its own beneficiary, which the rule itself names.
  const hasBeneficiaries = (beneficiaryCount.data ?? 0) > 0;
  const beneficiaries =
    editing?.destinationType === "beneficiary" ? [{ id: editing.destination.id, name: editing.destination.name }] : [];

  return (
    <Panel>
      <SplitRuleForm
        incomeKobo={summary.data.baselineSalary}
        rules={rules.data.data.map(toExistingRule)}
        wallets={wallets.data.map((wallet) => ({ id: wallet.id, name: wallet.name, detail: wallet.category.name }))}
        beneficiaries={beneficiaries}
        beneficiaryNotice={hasBeneficiaries ? "Rules that pay a beneficiary cannot be set up here yet. Choose a wallet for now." : undefined}
        editing={editing ? toExistingRule(editing) : undefined}
        initialDestination={initialDestination}
        onSubmit={(payload) => (editing ? updateSplitRule(editing.id, payload) : createSplitRule(payload))}
        onSaved={async (status) => {
          await refresh();
          if (editing) {
            toast.success(`${editing.name} saved.`);
            router.push(`/split-rules/${editing.id}`);
          } else {
            setCreated(status);
          }
        }}
      />
    </Panel>
  );
}
