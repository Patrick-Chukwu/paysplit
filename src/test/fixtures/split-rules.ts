/* GET /split-rules/{id} as the sandbox returned it on 2026-12-11, with fake ids. */
export const apiSplitRule = {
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
