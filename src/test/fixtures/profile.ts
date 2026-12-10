import type { NotificationPreferences } from "@/features/profile/schemas";
import { apiOnboarding, apiUser } from "./auth";
import { apiIncome, apiSalaryAccount } from "./dashboard";

/* GET /users/me/profile and /users/me/notification-preferences as the sandbox returned them. Ids are fake. */

export const apiNotificationPreferences: NotificationPreferences = {
  preferences: {
    push: { salaryReceived: true, splitCompleted: true, transferUpdates: true, accountUpdates: true },
    sms: { salaryReceived: true, splitCompleted: false, transferUpdates: true, accountUpdates: true },
    email: { salaryReceived: true, splitCompleted: true, transferUpdates: true, accountUpdates: true },
  },
  topics: {
    salaryReceived: "Salary received in your PaySplit account",
    splitCompleted: "Split rules ran and money was distributed",
    transferUpdates: "Beneficiary transfer succeeded, failed or was reversed",
    accountUpdates: "Security and account updates (KYC, password, setup)",
  },
  deliveredChannels: ["email"],
};

export const apiProfile = {
  user: { ...apiUser, phoneNumber: "+2348034567890", countryCode: "NG", currencyCode: "NGN" },
  accountId: "USER00000001",
  memberSince: apiUser.createdAt,
  tier: 1,
  namesLocked: false,
  salaryAccount: apiSalaryAccount,
  income: apiIncome,
  security: { passwordLastUpdated: apiUser.passwordSetAt },
  notificationPreferences: apiNotificationPreferences,
  onboarding: apiOnboarding,
};
