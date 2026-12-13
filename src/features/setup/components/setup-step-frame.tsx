"use client";

import { useEffect, useRef, type FormEventHandler, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { PendingButton } from "@/components/ui/pending-button";

export type SetupFooterAction = {
  label: string;
  onClick?: () => void;
  /** Makes the primary button submit the step's form. */
  submit?: boolean;
  pending?: boolean;
  pendingLabel?: string;
  disabled?: boolean;
};

type SetupStepFrameProps = {
  title: string;
  /** The step's form handler; omit for a step with nothing to save, such as a done step being viewed. */
  onSubmit?: FormEventHandler<HTMLFormElement>;
  secondary?: SetupFooterAction;
  primary: SetupFooterAction;
  children: ReactNode;
};

/**
 * One checklist step: its heading, which takes focus whenever the step
 * changes, the scrolling fields, and the shared footer with two equal
 * buttons. The primary button shows progress and is disabled while saving,
 * so a step cannot be submitted twice.
 */
export function SetupStepFrame({ title, onSubmit, secondary, primary, children }: SetupStepFrameProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  const busy = Boolean(primary.pending);

  return (
    <form noValidate onSubmit={onSubmit ?? ((event) => event.preventDefault())} className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 pt-2 pb-6">
        <h3 ref={headingRef} tabIndex={-1} className="rounded-sm text-lg font-medium text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring">
          {title}
        </h3>
        {children}
      </div>
      {/* Side by side from small screens up; stacked with the primary on top on phones, where the finish label would not fit. */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 p-6 sm:grid sm:grid-cols-2">
        {secondary ? (
          <Button type="button" variant="outline" size="lg" className="bg-card font-normal" onClick={secondary.onClick} disabled={busy || secondary.disabled}>
            {secondary.label}
          </Button>
        ) : null}
        <PendingButton
          type={primary.submit ? "submit" : "button"}
          size="lg"
          className={secondary ? "font-normal" : "col-span-2 font-normal"}
          onClick={primary.submit ? undefined : primary.onClick}
          pending={busy}
          pendingLabel={primary.pendingLabel ?? "Saving…"}
          disabled={primary.disabled}
        >
          {primary.label}
        </PendingButton>
      </div>
    </form>
  );
}
