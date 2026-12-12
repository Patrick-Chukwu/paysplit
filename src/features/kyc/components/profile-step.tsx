"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PendingButton } from "@/components/ui/pending-button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryState } from "@/components/ui/query-state";
import { saveKycProfile } from "../api";
import { useCountries, useKycFormErrors, useRefreshOnboarding } from "../hooks";
import { phoneExample } from "../phone";
import { profileFormSchema } from "../schemas";
import type { Country, KycStatusResponse, ProfileFormInput, ProfileFormOutput } from "../types";
import { StepFrame } from "./step-frame";

function ProfileForm({ countries, profile }: { countries: Country[]; profile: KycStatusResponse["steps"]["profile"] }) {
  const refresh = useRefreshOnboarding();
  const form = useForm<ProfileFormInput, unknown, ProfileFormOutput>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { countryCode: profile.countryCode ?? "NG", phoneNumber: profile.phoneNumber ?? "" },
  });
  const { formError, alertRef, showError, clearFormError } = useKycFormErrors(form, "profile");
  const mutation = useMutation({ mutationFn: saveKycProfile });
  const countryCode = useWatch({ control: form.control, name: "countryCode" });
  const country = countries.find((c) => c.code === countryCode);
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    clearFormError();
    try {
      await mutation.mutateAsync(values);
      await refresh();
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <FormField id="kyc-country" label="Country" error={errors.countryCode?.message}>
        {(controlProps) => (
          <Controller
            control={form.control}
            name="countryCode"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} name={field.name}>
                <SelectTrigger {...controlProps} ref={field.ref} onBlur={field.onBlur} className="h-control w-full rounded-control bg-card px-4 text-base shadow-xs">
                  <SelectValue placeholder="Choose your country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        )}
      </FormField>
      <FormField
        id="kyc-phone"
        label="Mobile Phone Number"
        error={errors.phoneNumber?.message}
        hint={<p className="text-sm text-muted-foreground">We&apos;ll use this number for verification and messages about your account.</p>}
      >
        {(controlProps) => (
          <div className="flex">
            <span className="flex h-control items-center rounded-l-control border border-r-0 border-input bg-muted px-4 text-base text-foreground">
              <span className="sr-only">Country code </span>
              {country?.dialCode ?? "+"}
            </span>
            <Input
              {...controlProps}
              type="tel"
              autoComplete="tel-national"
              placeholder={phoneExample(countryCode)}
              className="rounded-l-none"
              {...form.register("phoneNumber")}
            />
          </div>
        )}
      </FormField>
      <PendingButton type="submit" size="lg" className="mt-4 w-full" pending={mutation.isPending} pendingLabel="Saving…">
        Continue
      </PendingButton>
    </form>
  );
}

/** Step 1: country and mobile number. */
export function ProfileStep({ profile }: { profile: KycStatusResponse["steps"]["profile"] }) {
  const countries = useCountries();
  return (
    <StepFrame title="Profile Basics" description="Select your operating region and default currency for salary processing.">
      <QueryState
        query={countries}
        loading={
          <div className="flex flex-col gap-6">
            <Skeleton className="h-[4.75rem] w-full" />
            <Skeleton className="h-[4.75rem] w-full" />
            <Skeleton className="mt-4 h-14 w-full rounded-xl" />
          </div>
        }
        errorMessage="We could not load the list of countries."
      >
        {(data) => <ProfileForm countries={data} profile={profile} />}
      </QueryState>
    </StepFrame>
  );
}
