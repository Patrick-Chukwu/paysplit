import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { BeneficiaryForm } from "./beneficiary-form";
import { expectNoAxeViolations } from "@/test/axe";

const PROXY = `${window.location.origin}/api/proxy`;
const BANKS = [
  { code: "044", name: "ACCESS BANK" },
  { code: "058", name: "GUARANTY TRUST BANK" },
  { code: "057", name: "ZENITH BANK" },
];
const CATEGORIES = [{ id: "00000000-0000-4000-8000-000000000013", name: "Food & Drinks", slug: "food-drinks" }];
const RESOLVED = { bankCode: "057", bankName: "ZENITH BANK", accountNumber: "1029284756", accountName: "FUNKE ADEBAYO" };

let resolveCalls: unknown[] = [];
const server = setupServer(
  http.get(`${PROXY}/banks`, () => HttpResponse.json(BANKS)),
  http.get(`${PROXY}/categories`, () => HttpResponse.json(CATEGORIES)),
  http.post(`${PROXY}/beneficiaries/resolve`, async ({ request }) => {
    resolveCalls.push(await request.json());
    return HttpResponse.json(RESOLVED);
  }),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  resolveCalls = [];
});
afterAll(() => server.close());

function renderForm() {
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <BeneficiaryForm onSaved={onSaved} />
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), onSaved };
}

async function chooseBank(user: ReturnType<typeof userEvent.setup>, search: string, name: string) {
  const bank = await screen.findByRole("combobox", { name: /^Bank Name/ });
  await user.type(bank, search);
  await user.click(screen.getByRole("option", { name }));
}

describe("BeneficiaryForm account lookup", () => {
  it("filters the banks as the user types and picks one with the keyboard", async () => {
    const { user } = renderForm();
    const bank = await screen.findByRole("combobox", { name: /^Bank Name/ });
    await user.type(bank, "zen");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByText("1 match")).toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(bank).toHaveValue("ZENITH BANK");
    expect(bank).toHaveAttribute("aria-expanded", "false");
  });

  it("looks the account up only once all 10 digits are in, then shows the name", async () => {
    const { user } = renderForm();
    await chooseBank(user, "zen", "ZENITH BANK");
    const accountNumber = screen.getByLabelText("Account Number (10 Digits)");

    await user.type(accountNumber, "102928475");
    expect(resolveCalls).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Save beneficiary" })).toBeDisabled();

    await user.type(accountNumber, "6");
    expect(await screen.findByText("FUNKE ADEBAYO")).toBeInTheDocument();
    expect(resolveCalls).toEqual([{ bankCode: "057", accountNumber: "1029284756" }]);
    // The field points at the lookup result, and the result sits in a live region that announces it.
    const describedBy = accountNumber.getAttribute("aria-describedby")?.split(" ") ?? [];
    const result = describedBy.map((id) => document.getElementById(id)?.textContent).join(" ");
    expect(result).toContain("Account name: FUNKE ADEBAYO");
    expect(screen.getByText("FUNKE ADEBAYO").closest("[role=status]")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("button", { name: "Save beneficiary" })).toBeEnabled();
  });

  it("explains an account the bank cannot find, without the server's text", async () => {
    server.use(
      http.post(`${PROXY}/beneficiaries/resolve`, () =>
        HttpResponse.json(
          { message: "raw provider message", error: "Unprocessable Entity", statusCode: 422, code: "ACCOUNT_NOT_FOUND" },
          { status: 422 },
        ),
      ),
    );
    const { user } = renderForm();
    await chooseBank(user, "acc", "ACCESS BANK");
    await user.type(screen.getByLabelText("Account Number (10 Digits)"), "0000000000");

    expect(await screen.findByText(/could not find this account/)).toBeInTheDocument();
    expect(screen.queryByText(/raw provider message/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save beneficiary" })).toBeDisabled();
  });

  it("saves without sending the account name and passes on the new id", async () => {
    let sent: unknown;
    server.use(
      http.post(`${PROXY}/beneficiaries`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ id: "00000000-0000-4000-8000-000000000020", accountName: "FUNKE ADEBAYO" }, { status: 201 });
      }),
    );
    const { user, onSaved } = renderForm();
    await chooseBank(user, "zen", "ZENITH BANK");
    await user.type(screen.getByLabelText("Account Number (10 Digits)"), "1029284756");
    await screen.findByText("FUNKE ADEBAYO");
    await user.click(screen.getByRole("combobox", { name: "Select Category" }));
    await user.click(await screen.findByRole("option", { name: "Food & Drinks" }));
    await user.click(screen.getByRole("button", { name: "Save and create split rule" }));

    await vi.waitFor(() =>
      expect(onSaved).toHaveBeenCalledWith({ id: "00000000-0000-4000-8000-000000000020", accountName: "FUNKE ADEBAYO" }, "save-and-rule"),
    );
    expect(sent).toEqual({ bankCode: "057", accountNumber: "1029284756", categoryId: CATEGORIES[0].id });
  });

  it("puts a duplicate beneficiary error on the account number", async () => {
    server.use(
      http.post(`${PROXY}/beneficiaries`, () =>
        HttpResponse.json({ message: "exists", error: "Conflict", statusCode: 409, code: "BENEFICIARY_EXISTS" }, { status: 409 }),
      ),
    );
    const { user } = renderForm();
    await chooseBank(user, "zen", "ZENITH BANK");
    const accountNumber = screen.getByLabelText("Account Number (10 Digits)");
    await user.type(accountNumber, "1029284756");
    await screen.findByText("FUNKE ADEBAYO");
    await user.click(screen.getByRole("combobox", { name: "Select Category" }));
    await user.click(await screen.findByRole("option", { name: "Food & Drinks" }));
    await user.click(screen.getByRole("button", { name: "Save beneficiary" }));

    await vi.waitFor(() => expect(accountNumber).toHaveAccessibleDescription(/already saved this account/));
    expect(accountNumber).toHaveFocus();
  });
});

describe("BeneficiaryForm accessibility", () => {
  it("has no axe violations once the bank list has loaded", async () => {
    renderForm();
    await screen.findByRole("combobox", { name: /^Bank Name/ });
    await expectNoAxeViolations(document.body);
  });
});
