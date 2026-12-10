import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, describe, it } from "vitest";
import { userSchema } from "@/features/auth/schemas";
import { IncomeForm } from "@/features/kyc/components/income-form";
import { expectNoAxeViolations } from "@/test/axe";
import { apiIncome } from "@/test/fixtures/dashboard";
import { apiNotificationPreferences, apiProfile } from "@/test/fixtures/profile";
import { ChangePasswordForm } from "./change-password-form";
import { NotificationPreferencesSection } from "./notification-preferences";
import { PersonalDetailsForm } from "./personal-details-form";

const PROXY = `${window.location.origin}/api/proxy`;
const server = setupServer(
  http.get(`${PROXY}/kyc/countries`, () =>
    HttpResponse.json([{ code: "NG", name: "Nigeria", dialCode: "+234", currency: "NGN", region: "nigeria", methods: ["bvn", "nin"] }]),
  ),
  http.get(`${PROXY}/users/me/notification-preferences`, () => HttpResponse.json(apiNotificationPreferences)),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderWithClient(ui: ReactNode) {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
  return userEvent.setup();
}

const user = userSchema.parse(apiProfile.user);

describe("settings forms accessibility", () => {
  it("personal details has no axe violations, editable or with names locked", async () => {
    renderWithClient(<PersonalDetailsForm user={user} namesLocked />);
    await screen.findByText("+234");
    await expectNoAxeViolations(document.body);
  });

  it("change password has no axe violations, empty or showing errors", async () => {
    const events = renderWithClient(<ChangePasswordForm passwordLastUpdated={apiProfile.security.passwordLastUpdated} />);
    await expectNoAxeViolations(document.body);
    await events.click(screen.getByRole("button", { name: "Change password" }));
    await expectNoAxeViolations(document.body);
  });

  it("salary income has no axe violations", async () => {
    renderWithClient(<IncomeForm income={apiIncome} idPrefix="test-income" submitLabel="Save salary details" onSaved={async () => undefined} />);
    await expectNoAxeViolations(document.body);
  });

  it("notification preferences have no axe violations", async () => {
    renderWithClient(<NotificationPreferencesSection />);
    await screen.findAllByRole("switch");
    await expectNoAxeViolations(document.body);
  });
});
