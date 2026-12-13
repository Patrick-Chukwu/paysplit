"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/components/ui/password-input";
import { PendingButton } from "@/components/ui/pending-button";
import type { AuthAction } from "../errors";
import { useAuthFormErrors } from "../hooks";
import { newPasswordFormSchema } from "../schemas";
import type { NewPasswordFormValues } from "../types";
import { AuthModalActions, AuthModalBody } from "./auth-modal";
import { PasswordRules } from "./password-rules";

type NewPasswordFormProps<TResult> = {
  onSubmit: (values: NewPasswordFormValues) => Promise<TResult>;
  onSuccess: (result: TResult) => void;
  action: AuthAction;
  submitLabel: string;
  pendingLabel: string;
};

/** A new password and its confirmation, with the rules shown live. Shared by sign-up and password reset. */
export function NewPasswordForm<TResult>({ onSubmit, onSuccess, action, submitLabel, pendingLabel }: NewPasswordFormProps<TResult>) {
  const form = useForm<NewPasswordFormValues>({
    resolver: zodResolver(newPasswordFormSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { formError, alertRef, showError, clearFormError } = useAuthFormErrors(form, action);
  const mutation = useMutation({ mutationFn: onSubmit });
  const password = useWatch({ control: form.control, name: "password" });
  const { errors } = form.formState;

  const handleSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      onSuccess(await mutation.mutateAsync(values));
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={handleSubmit}>
      <AuthModalBody>
        {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
        <FormField id="new-password" label="Password" error={errors.password?.message} hint={<PasswordRules password={password} />}>
          {(controlProps) => <PasswordInput {...controlProps} autoComplete="new-password" placeholder="Enter your password" {...form.register("password")} />}
        </FormField>
        <FormField id="confirm-password" label="Confirm Password" error={errors.confirmPassword?.message}>
          {(controlProps) => <PasswordInput {...controlProps} autoComplete="new-password" placeholder="Enter your password again" {...form.register("confirmPassword")} />}
        </FormField>
      </AuthModalBody>
      <AuthModalActions>
        <PendingButton type="submit" size="lg" className="w-full" pending={mutation.isPending} pendingLabel={pendingLabel}>
          {submitLabel}
        </PendingButton>
      </AuthModalActions>
    </form>
  );
}
