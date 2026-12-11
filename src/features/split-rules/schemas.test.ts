import { describe, expect, it } from "vitest";
import { splitRuleSchema, toExistingRule } from "./schemas";

/* GET /split-rules/{id} as the sandbox returned it on 2026-12-11, with fake ids. */
const apiRule = {
  id: "rule-1",
  name: "Test Rule",
  priority: 1,
  status: "active",
  destinationType: "wallet",
  destination: { type: "wallet", id: "wallet-1", name: "Test Wallet", label: "Test Wallet (wallet)", color: "#22A447", paused: false },
  method: "percentage",
  value: 10,
  displayValue: "10%",
  plannedAmount: 2500000,
  allocatedThisMonth: 0,
  createdAt: "2026-12-11T17:05:00.414Z",
  updatedAt: "2026-12-11T17:05:00.414Z",
};

describe("toExistingRule", () => {
  it("turns the API's percent into hundredths, the unit the allocation maths uses", () => {
    expect(toExistingRule(splitRuleSchema.parse({ ...apiRule, value: 12.5 }))).toMatchObject({ method: "percentage", amount: 1250, destinationId: "wallet-1" });
  });

  it("keeps a fixed rule's kobo as they are", () => {
    expect(toExistingRule(splitRuleSchema.parse({ ...apiRule, method: "fixed", value: 3000000 }))).toMatchObject({ method: "fixed", amount: 3000000 });
  });
});
