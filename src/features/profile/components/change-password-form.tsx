"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/components/ui/password-input";
import { PendingButton } from "@/components/ui/pending-button";
import { PasswordRules } from "@/features/auth/components/password-rules";
import { formatDate } from "@/lib/dates";
import { changePassword } from "../api";
import { useProfileFormErrors } from "../hooks";
import { changePasswordFormSchema } from "../schemas";
import type { ChangePasswordFormValues } from "../types";

const EMPTY: ChangePasswordFormValues = { currentPassword: "", newPassword: "", confirmPassword: "" };

/**
 * Changes the password. The API signs out every other device; this one stays
 * signed in with a new token, unless the server could not store one, in which
 * case the user is sent to sign in with the new password.
 */
export function ChangePasswordForm({ passwordLastUpdated }: { passwordLastUpdated: string | null }) {
  const form = useForm<ChangePasswordFormValues>({ resolver: zodResolver(changePasswordFormSchema), defaultValues: EMPTY });
  const { formError, alertRef, showError, clearFormError } = useProfileFormErrors(form, "change-password");
  const mutation = useMutation({ mutationFn: changePassword });
  const newPassword = useWatch({ control: form.control, name: "newPassword" });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      const result = await mutation.mutateAsync(values);
      if (result.signedOut) {
        window.location.replace("/sign-in");
        return;
      }
      form.reset(EMPTY);
      toast.success("Password changed. Your other devices have been signed out.");
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-foreground">Password</p>
        {passwordLastUpdated ? <p className="text-sm text-muted-foreground">Last updated {formatDate(passwordLastUpdated)}</p> : null}
      </div>
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <FormField id="settings-current-password" label="Current password" error={errors.currentPassword?.message}>
        {(controlProps) => <PasswordInput {...controlProps} autoComplete="current-password" placeholder="Enter current password" {...form.register("currentPassword")} />}
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="settings-new-password"
          label="New password"
          error={errors.newPassword?.message}
          hint={<PasswordRules password={newPassword} />}
        >
          {(controlProps) => <PasswordInput {...controlProps} autoComplete="new-password" placeholder="Enter new password" {...form.register("newPassword")} />}
        </FormField>
        <FormField id="settings-confirm-password" label="Confirm new password" error={errors.confirmPassword?.message}>
          {(controlProps) => <PasswordInput {...controlProps} autoComplete="new-password" placeholder="Re-enter new password" {...form.register("confirmPassword")} />}
        </FormField>
      </div>
      <p className="text-sm text-muted-foreground">Changing your password signs you out on your other devices.</p>
      <PendingButton type="submit" size="lg" className="self-start" pending={mutation.isPending} pendingLabel="Changing password…">
        Change password
      </PendingButton>
    </form>
  );
}
