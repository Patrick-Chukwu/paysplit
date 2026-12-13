import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { KycStatusResponse } from "@/features/kyc/types";
import { apiCountries, kycStatus, onboarding } from "@/test/fixtures/kyc";
import { OnboardingWizard } from "./onboarding-wizard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/onboarding",
}));

const PROXY = `${window.location.origin}/api/proxy`;
const server = setupServer();
const writes: string[] = [];

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
  server.events.on("request:start", ({ request }) => {
    if (request.method !== "GET") writes.push(`${request.method} ${new URL(request.url).pathname}`);
  });
});
afterEach(() => {
  server.resetHandlers();
  writes.length = 0;
});
afterAll(() => server.close());

function renderWizard(status: KycStatusResponse) {
  server.use(
    http.get(`${PROXY}/kyc/status`, () => HttpResponse.json(status)),
    http.get(`${PROXY}/setup/progress`, () => HttpResponse.json({ onboarding: onboarding() })),
    http.get(`${PROXY}/kyc/countries`, () => HttpResponse.json(apiCountries)),
  );
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <OnboardingWizard />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

describe("OnboardingWizard", () => {
  it("resumes at the first incomplete step, with the done steps marked", async () => {
    renderWizard(kycStatus({ profile: { completed: true, countryCode: "NG", phoneNumber: "+2348034567890" }, currentStep: "identity" }));

    expect(await screen.findByRole("heading", { level: 2, name: "Select Verification Region" })).toBeInTheDocument();
    const steps = within(screen.getByRole("list", { name: "Onboarding steps" })).getAllByRole("listitem");
    expect(steps[0]).toHaveTextContent("Profile Basics, completed");
    expect(steps[1]).toHaveAttribute("aria-current", "step");
    expect(steps[2]).toHaveTextContent("Biometrics Liveness, not started");
    expect(await screen.findByRole("radio", { name: /Nigeria Identity/ })).toBeChecked();
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
  });

  it("skips to the dashboard without saving or advancing anything", async () => {
    const user = renderWizard(kycStatus());

    expect(await screen.findByRole("heading", { level: 2, name: "Profile Basics" })).toBeInTheDocument();
    const skip = screen.getByRole("link", { name: "Skip step and finish later" });
    expect(skip).toHaveAttribute("href", "/dashboard");

    await user.click(skip);

    expect(writes).toEqual([]);
    expect(screen.getByRole("heading", { level: 2, name: "Profile Basics" })).toBeInTheDocument();
  });
});
