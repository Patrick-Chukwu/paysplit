import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Onboarding } from "@/features/auth/types";
import { queryKeys } from "@/lib/query-keys";
import { apiSplitRulesSummary, apiWallet } from "@/test/fixtures/dashboard";
import { kycStatus, onboarding } from "@/test/fixtures/kyc";
import { apiSplitRule } from "@/test/fixtures/split-rules";
import { SetupChecklistModal } from "./setup-checklist-modal";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const PROXY = `${window.location.origin}/api/proxy`;
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function progress(checklist: Partial<Onboarding["setupChecklist"]>) {
  const base = onboarding();
  return { onboarding: { ...base, setupChecklist: { ...base.setupChecklist, ...checklist } } };
}

function renderModal(checklist: Partial<Onboarding["setupChecklist"]>) {
  server.use(
    http.get(`${PROXY}/setup/progress`, () => HttpResponse.json(progress(checklist))),
    http.get(`${PROXY}/categories`, () => HttpResponse.json([apiWallet.category])),
    http.get(`${PROXY}/wallets/accent-colors`, () => HttpResponse.json([{ key: "green", hex: "#22A447" }])),
  );
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <SetupChecklistModal open onClose={onClose} />
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), queryClient, onClose };
}

describe("SetupChecklistModal", () => {
  it("opens at the first incomplete step, with the done steps marked", async () => {
    renderModal({ salaryDateSet: true });

    const dialog = screen.getByRole("dialog", { name: "Configure your Salary Partitions" });
    const heading = await within(dialog).findByRole("heading", { name: "Create First Wallet" });
    expect(heading).toHaveFocus();
    const steps = within(dialog).getAllByRole("listitem");
    expect(steps[0]).toHaveTextContent("Income");
    expect(steps[0]).toHaveTextContent("completed");
    expect(steps[1]).toHaveAttribute("aria-current", "step");
    expect(steps[2]).toHaveTextContent("not started");
  });

  it("saves the rule on finish, refreshes everything setup touched and closes", async () => {
    server.use(
      http.get(`${PROXY}/kyc/status`, () => HttpResponse.json(kycStatus({ kycStatus: "approved", currentStep: null }))),
      http.get(`${PROXY}/split-rules/summary`, () => HttpResponse.json(apiSplitRulesSummary)),
      http.get(`${PROXY}/split-rules`, () => HttpResponse.json({ data: [], pagination: { total: 0, page: 1, limit: 100, pages: 0 } })),
      http.get(`${PROXY}/wallets`, () => HttpResponse.json([apiWallet])),
      http.post(`${PROXY}/split-rules`, () => HttpResponse.json({ rule: apiSplitRule }, { status: 201 })),
    );
    const { user, queryClient, onClose } = renderModal({ salaryDateSet: true, hasWallet: true, hasBeneficiary: true });
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    await user.type(await screen.findByLabelText(/^Rule Name/), "Rainy day");
    await user.type(screen.getByLabelText("Percentage of salary"), "10");
    await user.click(screen.getByRole("button", { name: "Complete Setup & Launch Dashboard" }));

    await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
    const refreshed = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    for (const key of [queryKeys.dashboard.all, queryKeys.setup.all, queryKeys.wallets.all, queryKeys.beneficiaries.all, queryKeys.splitRules.all]) {
      expect(refreshed).toContainEqual(key);
    }
  });
});
