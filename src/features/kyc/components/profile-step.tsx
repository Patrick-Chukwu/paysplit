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
import { phoneExample, toNationalNumber } from "../phone";
import { profileFormSchema } from "../schemas";
import type { Country, KycStatusResponse, ProfileFormInput, ProfileFormOutput } from "../types";

type ProfileStepProps = {
  profile: KycStatusResponse["steps"]["profile"];
  /** Runs once the profile is saved and onboarding has been refetched. */
  onSaved: () => void;
};

function ProfileForm({ countries, profile, onSaved }: ProfileStepProps & { countries: Country[] }) {
  const refresh = useRefreshOnboarding();
  const form = useForm<ProfileFormInput, unknown, ProfileFormOutput>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      countryCode: profile.countryCode ?? "NG",
      phoneNumber: profile.phoneNumber ? toNationalNumber(profile.countryCode ?? "NG", profile.phoneNumber) : "",
    },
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
      onSaved();
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col gap-4">
      {formError ? <FormAlert ref={alertRef}>{formError}</FormAlert> : null}
      <FormField id="kyc-country" label="Country" error={errors.countryCode?.message}>
        {(controlProps) => (
          <Controller
            control={form.control}
            name="countryCode"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} name={field.name}>
                <SelectTrigger {...controlProps} ref={field.ref} onBlur={field.onBlur} className="h-control data-[size=default]:h-control w-full rounded-control bg-card px-4 text-base shadow-xs">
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
      <FormField id="kyc-phone" label="Mobile Phone Number" error={errors.phoneNumber?.message}>
        {(controlProps) => (
          // The dial code follows the country above rather than being chosen
          // separately, so the two can never disagree.
          <div className="flex h-control rounded-control border border-input bg-card shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring has-[[aria-invalid=true]]:border-destructive">
            <span className="flex items-center border-r border-input px-3 text-base text-label">
              <span className="sr-only">Country code </span>
              {country?.dialCode ?? "+"}
            </span>
            <Input
              {...controlProps}
              type="tel"
              autoComplete="tel-national"
              placeholder={phoneExample(countryCode)}
              className="h-full border-0 shadow-none focus-visible:ring-0 aria-invalid:ring-0"
              {...form.register("phoneNumber")}
            />
          </div>
        )}
      </FormField>
      <div className="mt-auto pt-10">
        <PendingButton type="submit" size="lg" className="w-full" pending={mutation.isPending} pendingLabel="Saving…">
          Continue
        </PendingButton>
      </div>
    </form>
  );
}

/** Step 1: country and mobile number. Also shown again, filled in, when the user goes back to correct it. */
export function ProfileStep({ profile, onSaved }: ProfileStepProps) {
  const countries = useCountries();
  return (
    <QueryState
      query={countries}
      loading={
        <div className="flex flex-col gap-4">
          <Skeleton className="h-[5.25rem] w-full" />
          <Skeleton className="h-[5.25rem] w-full" />
        </div>
      }
      errorMessage="We could not load the list of countries."
    >
      {(data) => <ProfileForm countries={data} profile={profile} onSaved={onSaved} />}
    </QueryState>
  );
}
