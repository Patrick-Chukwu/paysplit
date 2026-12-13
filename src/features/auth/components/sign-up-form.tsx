"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PendingButton } from "@/components/ui/pending-button";
import { signup } from "../api";
import { useAuthFormErrors } from "../hooks";
import { savePendingEmail } from "../pending-email";
import { signUpFormSchema } from "../schemas";
import type { SignUpFormValues } from "../types";
import { AuthModalActions, AuthModalBody } from "./auth-modal";

/** Step one of sign-up: name and email. A code is then sent to the email. */
export function SignUpForm() {
  const router = useRouter();
  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: { firstName: "", lastName: "", email: "" },
  });
  const { formError, alertRef, showError, clearFormError } = useAuthFormErrors(form, "sign-up");
  const mutation = useMutation({ mutationFn: signup });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      const result = await mutation.mutateAsync(values);
      savePendingEmail("sign-up", result.email, result.resendAvailableInSeconds);
      router.push("/sign-up/verify");
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit}>
      <AuthModalBody>
        {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="sign-up-first-name" label="First Name" error={errors.firstName?.message}>
            {(controlProps) => (
              <Input {...controlProps} autoComplete="given-name" placeholder="Enter first name" {...form.register("firstName")} />
            )}
          </FormField>
          <FormField id="sign-up-last-name" label="Last Name" error={errors.lastName?.message}>
            {(controlProps) => (
              <Input {...controlProps} autoComplete="family-name" placeholder="Enter last name" {...form.register("lastName")} />
            )}
          </FormField>
        </div>
        {/* The design reads "Email or phone number", but the API signs up by email only. */}
        <FormField id="sign-up-email" label="Email" error={errors.email?.message}>
          {(controlProps) => (
            <Input {...controlProps} type="email" autoComplete="email" placeholder="Enter your email" {...form.register("email")} />
          )}
        </FormField>
      </AuthModalBody>
      <AuthModalActions>
        <PendingButton type="submit" size="lg" className="w-full" pending={mutation.isPending} pendingLabel="Creating account…">
          Confirm
        </PendingButton>
      </AuthModalActions>
    </form>
  );
}
