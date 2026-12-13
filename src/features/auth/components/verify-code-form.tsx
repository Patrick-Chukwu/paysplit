"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { CodeInput } from "@/components/ui/code-input";
import { FormAlert } from "@/components/ui/form-alert";
import { PendingButton } from "@/components/ui/pending-button";
import type { AuthAction } from "../errors";
import { toAuthFormError } from "../errors";
import { useAuthFormErrors, useResendCooldown } from "../hooks";
import { verifyCodeFormSchema } from "../schemas";
import type { VerifyCodeFormValues } from "../types";
import { AuthModalBody } from "./auth-modal";

type VerifyCodeFormProps = {
  /** Seconds until the first resend is allowed. */
  initialCooldownSeconds: number;
  onVerify: (code: string) => Promise<unknown>;
  /** Sends a new code and returns the seconds until the next resend is allowed. */
  onResend: () => Promise<number>;
  onVerified: () => void;
  verifyAction: AuthAction;
  resendAction: AuthAction;
  submitLabel: string;
  pendingLabel: string;
};

function formatCountdown(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** The 6-digit code step, shared by sign-up and password reset, with a resend cooldown. */
export function VerifyCodeForm({
  initialCooldownSeconds,
  onVerify,
  onResend,
  onVerified,
  verifyAction,
  resendAction,
  submitLabel,
  pendingLabel,
}: VerifyCodeFormProps) {
  const form = useForm<VerifyCodeFormValues>({
    resolver: zodResolver(verifyCodeFormSchema),
    defaultValues: { code: "" },
  });
  const { formError, alertRef, showError, clearFormError } = useAuthFormErrors(form, verifyAction);
  const verify = useMutation({ mutationFn: onVerify });
  const resend = useMutation({ mutationFn: onResend });
  const cooldown = useResendCooldown(initialCooldownSeconds);
  const codeError = form.formState.errors.code?.message;

  const onSubmit = form.handleSubmit(async ({ code }) => {
    clearFormError();
    try {
      await verify.mutateAsync(code);
      onVerified();
    } catch (error) {
      showError(error);
    }
  });

  async function handleResend() {
    clearFormError();
    try {
      cooldown.restart(await resend.mutateAsync());
      form.resetField("code");
      toast.success("We sent a new code. Check your email.");
    } catch (error) {
      toast.error(toAuthFormError(error, resendAction).message);
    }
  }

  return (
    <form noValidate onSubmit={onSubmit}>
      <AuthModalBody className="gap-5 pt-6">
        {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
        <div className="flex flex-col items-center gap-2">
          <Controller
            control={form.control}
            name="code"
            render={({ field }) => (
              <CodeInput
                id="verification-code"
                label="Verification code"
                className="items-center"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                invalid={Boolean(codeError)}
                describedBy={codeError ? "verification-code-error" : undefined}
              />
            )}
          />
          {codeError ? (
            <p id="verification-code-error" className="text-center text-sm text-destructive">
              {codeError}
            </p>
          ) : null}
        </div>

        <p className="text-center text-sm text-muted-foreground">
          Didn&apos;t get a code?{" "}
          {cooldown.canResend ? (
            <>
              <button
                type="button"
                onClick={handleResend}
                disabled={resend.isPending}
                className="rounded-sm underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50"
              >
                {resend.isPending ? "Sending…" : "Click to resend"}
              </button>
              .
            </>
          ) : (
            <span>
              You can resend it in <span className="font-medium text-foreground tabular-nums">{formatCountdown(cooldown.secondsLeft)}</span>.
            </span>
          )}
        </p>

        <PendingButton type="submit" size="lg" className="w-full" pending={verify.isPending} pendingLabel={pendingLabel}>
          {submitLabel}
        </PendingButton>
      </AuthModalBody>
    </form>
  );
}
