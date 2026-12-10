import { z } from "zod";
import { onboardingSchema } from "@/features/auth/schemas";
import { parseNairaToKobo } from "@/lib/money";
import { validatePhoneNumber } from "./phone";

/*
 * Response shapes from sandbox calls to GET /kyc/status, /setup/progress,
 * /setup/income and /kyc/countries for an account that had not started KYC.
 * Status fields are plain strings: only "not_started" has been seen, so the
 * full set of values is not known yet (see verification.ts).
 */

const stepAttemptsSchema = z.object({
  status: z.string(),
  failureReason: z.string().nullable(),
  attemptsRemaining: z.number().nullable(),
  retryAvailableAt: z.string().nullable(),
});

export const kycStatusResponseSchema = z.object({
  kycStatus: z.string(),
  currentStep: z.string().nullable(),
  steps: z.object({
    profile: z.object({
      completed: z.boolean(),
      countryCode: z.string().nullable(),
      phoneNumber: z.string().nullable(),
      currencyCode: z.string().nullable(),
    }),
    identity: stepAttemptsSchema.extend({
      region: z.string().nullable(),
      method: z.string().nullable(),
      maskedIdNumber: z.string().nullable(),
    }),
    liveness: stepAttemptsSchema,
  }),
  onboarding: onboardingSchema,
});

export const setupProgressResponseSchema = z.object({
  onboarding: onboardingSchema,
});

export const countrySchema = z.object({
  code: z.string(),
  name: z.string(),
  dialCode: z.string(),
  currency: z.string(),
  region: z.string(),
  methods: z.array(z.string()),
});

export const countriesResponseSchema = z.array(countrySchema);

/*
 * Form schemas. Messages are shown to the user.
 */

export const profileFormSchema = z
  .object({
    countryCode: z.string().min(1, "Choose your country."),
    phoneNumber: z.string().trim().min(1, "Enter your mobile phone number."),
  })
  .transform((values, context) => {
    const result = validatePhoneNumber(values.countryCode, values.phoneNumber);
    if (!result.ok) {
      context.addIssue({ code: "custom", path: ["phoneNumber"], message: result.message });
      return z.NEVER;
    }
    return { countryCode: values.countryCode, phoneNumber: result.e164 };
  });

export const nigeriaIdentityFormSchema = z.object({
  method: z.enum(["bvn", "nin"], { message: "Choose BVN or NIN." }),
  idNumber: z
    .string()
    .trim()
    .min(1, "Enter your 11-digit number.")
    .regex(/^\d{11}$/, "Your number must be exactly 11 digits."),
});

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg"];

/** The API accepts PNG or JPG images of at most 2MB for documents and selfies. */
export const imageFileSchema = z
  .instanceof(File, { message: "Choose a photo to upload." })
  .refine((file) => ACCEPTED_IMAGE_TYPES.includes(file.type), "Upload a PNG or JPG image.")
  .refine((file) => file.size <= MAX_UPLOAD_BYTES, "The photo must be 2MB or smaller.");

export const internationalIdentityFormSchema = z.object({
  documentType: z.enum(["passport", "drivers_license"], { message: "Choose a document type." }),
  front: imageFileSchema,
  back: imageFileSchema.optional(),
});

export const incomeFormSchema = z
  .object({
    employerName: z
      .string()
      .trim()
      .min(1, "Enter your employer's name.")
      .max(120, "Your employer's name must be 120 characters or fewer."),
    monthlyAmount: z.string(),
    paydayDay: z.string().min(1, "Choose the day you are usually paid."),
  })
  .transform((values, context) => {
    const amount = parseNairaToKobo(values.monthlyAmount);
    if (!amount.ok) {
      const message =
        amount.reason === "empty"
          ? "Enter your monthly salary."
          : amount.reason === "too-many-decimals"
            ? "Use at most 2 decimal places."
            : amount.reason === "negative"
              ? "Your salary cannot be negative."
              : "Enter an amount in naira, like 850,000.";
      context.addIssue({ code: "custom", path: ["monthlyAmount"], message });
      return z.NEVER;
    }
    if (amount.kobo === 0) {
      context.addIssue({ code: "custom", path: ["monthlyAmount"], message: "Your salary must be more than ₦0." });
      return z.NEVER;
    }
    return { employerName: values.employerName, monthlyAmount: amount.kobo, paydayDay: Number(values.paydayDay) };
  });

/** The saved salary income, from sandbox PUT /setup/income. Amounts are kobo; dates are YYYY-MM-DD. */
export const incomeSchema = z.object({
  employerName: z.string(),
  monthlyAmount: z.number(),
  currency: z.string(),
  paydayDay: z.number(),
  paydayLabel: z.string(),
  nextPayday: z.string(),
  updatedAt: z.string(),
});
