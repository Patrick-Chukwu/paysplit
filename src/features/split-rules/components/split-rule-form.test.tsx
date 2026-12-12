import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ExistingRule } from "../form";
import { SplitRuleForm } from "./split-rule-form";

const INCOME = 85_000_000; // ₦850,000
const WALLETS = [
  { id: "wallet-rent", name: "Rent" },
  { id: "wallet-trip", name: "Dec Trip Fund" },
];
const RULES: ExistingRule[] = [
  { id: "rule-rent", name: "Rent", method: "fixed", amount: 30_000_000, status: "active", destinationType: "wallet", destinationId: "wallet-rent" },
];

function renderForm(props: Partial<Parameters<typeof SplitRuleForm>[0]> = {}) {
  const onSubmit = vi.fn().mockResolvedValue({});
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <SplitRuleForm incomeKobo={INCOME} rules={RULES} wallets={WALLETS} beneficiaries={[]} onSubmit={onSubmit} onSaved={onSaved} {...props} />
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), onSubmit, onSaved };
}

describe("SplitRuleForm", () => {
  it("shows what remains after the rule while typing", async () => {
    const { user } = renderForm({ initialDestination: { type: "wallet", id: "wallet-trip" } });
    await user.type(screen.getByLabelText("Percentage of salary"), "20");
    // ₦850,000 − ₦300,000 rent − ₦170,000 (20%) = ₦380,000.
    expect(screen.getByText(/After this rule, ₦380,000 of your ₦850,000 salary remains\./)).toBeInTheDocument();
  });

  it("blocks over-allocation with the exact overage", async () => {
    const { user, onSubmit } = renderForm({ initialDestination: { type: "wallet", id: "wallet-trip" } });
    await user.type(screen.getByLabelText(/^Rule Name/), "Trip");
    await user.type(screen.getByLabelText("Percentage of salary"), "70");
    await user.click(screen.getByRole("button", { name: "Review rule" }));

    // 70% is ₦595,000; with ₦300,000 rent that is ₦45,000 over.
    const value = screen.getByLabelText("Percentage of salary");
    expect(value).toHaveAccessibleDescription(/This would allocate ₦45,000 more than your monthly salary of ₦850,000/);
    expect(value).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("points to the existing rule instead of allowing a second one for a destination", () => {
    renderForm({ initialDestination: { type: "wallet", id: "wallet-rent" } });
    expect(screen.getByRole("link", { name: "Edit Rent" })).toHaveAttribute("href", "/split-rules/rule-rent/edit");
    expect(screen.getByRole("button", { name: "Review rule" })).toBeDisabled();
  });

  it("reviews before saving, and can save the rule as paused", async () => {
    const { user, onSubmit, onSaved } = renderForm({ initialDestination: { type: "wallet", id: "wallet-trip" } });
    await user.type(screen.getByLabelText(/^Rule Name/), "Trip");
    await user.click(screen.getByRole("radio", { name: "Fixed Amount (₦)" }));
    await user.type(screen.getByLabelText("Amount each month"), "50,000");
    await user.clear(screen.getByLabelText("Priority"));
    await user.type(screen.getByLabelText("Priority"), "5");
    await user.click(screen.getByRole("button", { name: "Review rule" }));

    expect(screen.getByRole("heading", { name: "Review your rule" })).toBeInTheDocument();
    expect(screen.getByText("₦50,000 fixed")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Save as paused" }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({
      name: "Trip",
      priority: 5,
      destinationType: "wallet",
      walletId: "wallet-trip",
      method: "fixed",
      value: 5_000_000,
      status: "paused",
    });
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith("paused"));
  });

  it("excludes the rule being edited from the total and sends percentages as percent", async () => {
    const { user, onSubmit } = renderForm({ editing: { ...RULES[0], priority: 1 } });
    const amount = screen.getByLabelText("Amount each month");
    expect(amount).toHaveValue("300000");
    await user.click(screen.getByRole("radio", { name: "Percentage (%)" }));
    await user.type(screen.getByLabelText("Percentage of salary"), "12.5");
    expect(screen.getByText(/After this rule, ₦743,750 of your ₦850,000 salary remains\./)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Review rule" }));
    await user.click(screen.getByRole("button", { name: "Activate Split Rule" }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ method: "percentage", value: 12.5, status: "active", walletId: "wallet-rent" });
  });
});
