import { z } from "zod";
import { PASSWORD_RULES, userSchema } from "@/features/auth/schemas";
import { incomeSchema } from "@/features/kyc/schemas";
import { validatePhoneNumber } from "@/features/kyc/phone";
import { salaryAccountSchema } from "@/features/salary-account/schemas";

/*
 * Form schemas for Settings. Messages are shown to the user. Request bodies
 * follow the spec's UpdatePersonalDetailsDto, ChangePasswordDto and
 * ProfileImageUploadDto.
 */

function nameField(label: string) {
  return z
    .string()
    .trim()
    .min(1, `Enter your ${label}.`)
    .max(100, `Your ${label} must be 100 characters or fewer.`);
}

/**
 * First name, last name and phone. `countryCode` is the country chosen at
 * KYC, if any, and only checks the number; it is not sent. The spec has no
 * way to remove a number, so the phone may be left blank only while none is
 * saved, and a blank phone is left out of the request.
 */
export const personalDetailsFormSchema = z
  .object({
    firstName: nameField("first name"),
    lastName: nameField("last name"),
    countryCode: z.string(),
    phoneNumber: z.string().trim(),
    hasSavedPhone: z.boolean(),
  })
  .transform((values, context) => {
    const details: { firstName: string; lastName: string; phoneNumber?: string } = {
      firstName: values.firstName,
      lastName: values.lastName,
    };
    if (values.phoneNumber === "") {
      if (values.hasSavedPhone) {
        context.addIssue({ code: "custom", path: ["phoneNumber"], message: "Enter your mobile phone number." });
        return z.NEVER;
      }
      return details;
    }
    const result = validatePhoneNumber(values.countryCode, values.phoneNumber);
    if (!result.ok) {
      context.addIssue({ code: "custom", path: ["phoneNumber"], message: result.message });
      return z.NEVER;
    }
    return { ...details, phoneNumber: result.e164 };
  });

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .min(1, "Create a new password.")
      .refine((value) => PASSWORD_RULES.every((rule) => rule.test(value)), "Your new password must meet every rule listed."),
    confirmPassword: z.string().min(1, "Enter your new password again."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "The new passwords do not match.",
    path: ["confirmPassword"],
  })
  .refine((values) => values.currentPassword === "" || values.newPassword !== values.currentPassword, {
    message: "Your new password must be different from your current one.",
    path: ["newPassword"],
  });

const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;
export const PROFILE_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** The API takes a PNG, JPG or WebP of at most 5MB. */
export const profileImageSchema = z
  .instanceof(File, { message: "Choose a photo to upload." })
  .refine((file) => PROFILE_IMAGE_TYPES.includes(file.type), "Upload a PNG, JPG or WebP image.")
  .refine((file) => file.size <= MAX_PROFILE_IMAGE_BYTES, "The photo must be 5MB or smaller.");

/** What /api/auth/change-password returns: whether this browser is still signed in afterwards. */
export const changePasswordResultSchema = z.object({ signedOut: z.boolean() });

export type ChangePasswordResult = z.infer<typeof changePasswordResultSchema>;

/*
 * GET /users/me/notification-preferences, and the body PUT returns, sampled
 * from the sandbox. Each channel maps a topic key to on or off; `topics`
 * describes each key. Topics are read from the response rather than listed
 * here, so a topic the API adds later still gets a switch.
 */
const channelPreferencesSchema = z.record(z.string(), z.boolean());

export const notificationPreferencesSchema = z.object({
  preferences: z.object({
    push: channelPreferencesSchema,
    sms: channelPreferencesSchema,
    email: channelPreferencesSchema,
  }),
  topics: z.record(z.string(), z.string()),
  /** The channels that actually send today; the others only store the choice. */
  deliveredChannels: z.array(z.string()),
});

export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;
export type NotificationChannel = keyof NotificationPreferences["preferences"];

/**
 * GET /users/me/profile, sampled from the sandbox. `user` is parsed with the
 * session's user schema, which strips internal fields such as roleId.
 */
export const profileResponseSchema = z.object({
  user: userSchema,
  accountId: z.string(),
  memberSince: z.string(),
  tier: z.number(),
  /** True once KYC is approved; PATCH /users/me then refuses name changes. */
  namesLocked: z.boolean(),
  salaryAccount: salaryAccountSchema,
  income: incomeSchema.nullable(),
  security: z.object({ passwordLastUpdated: z.string().nullable() }),
  notificationPreferences: notificationPreferencesSchema,
});

export type Profile = z.infer<typeof profileResponseSchema>;
