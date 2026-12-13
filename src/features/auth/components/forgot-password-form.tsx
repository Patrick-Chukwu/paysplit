"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PendingButton } from "@/components/ui/pending-button";
import { requestPasswordReset } from "../api";
import { useAuthFormErrors } from "../hooks";
import { RESET_CODE_COOLDOWN_SECONDS, savePendingEmail } from "../pending-email";
import { forgotPasswordFormSchema } from "../schemas";
import type { ForgotPasswordFormValues } from "../types";
import { AuthModalActions, AuthModalBody } from "./auth-modal";

/** Step one of password reset: the account's email. A code is sent if the account exists. */
export function ForgotPasswordForm() {
  const router = useRouter();
  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: "" },
  });
  const { formError, alertRef, showError, clearFormError } = useAuthFormErrors(form, "forgot-password");
  const mutation = useMutation({ mutationFn: requestPasswordReset });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    clearFormError();
    try {
      await mutation.mutateAsync(email);
      savePendingEmail("reset", email, RESET_CODE_COOLDOWN_SECONDS);
      router.push("/forgot-password/verify");
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit}>
      <AuthModalBody>
        {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
        <FormField id="forgot-email" label="Email" error={form.formState.errors.email?.message}>
          {(controlProps) => (
            <Input {...controlProps} type="email" autoComplete="email" placeholder="Enter your email" {...form.register("email")} />
          )}
        </FormField>
      </AuthModalBody>
      <AuthModalActions>
        <PendingButton type="submit" size="lg" className="w-full" pending={mutation.isPending} pendingLabel="Sending code…">
          Continue
        </PendingButton>
      </AuthModalActions>
    </form>
  );
}
