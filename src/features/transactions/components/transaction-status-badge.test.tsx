import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { toTransactionStatus, TransactionStatusBadge } from "./transaction-status-badge";

describe("toTransactionStatus", () => {
  it.each(["success", "pending", "failed", "reversed"] as const)("keeps the spec's %s", (status) => {
    expect(toTransactionStatus(status)).toBe(status);
  });

  it.each(["processing", "queued", "", null, "FAILED_MAYBE"])("shows the unrecognised %j as pending, never failed", (raw) => {
    expect(toTransactionStatus(raw)).toBe("pending");
  });
});

describe("TransactionStatusBadge", () => {
  it("names each status in text", () => {
    render(
      <>
        <TransactionStatusBadge status="success" />
        <TransactionStatusBadge status="pending" />
        <TransactionStatusBadge status="failed" />
        <TransactionStatusBadge status="reversed" />
      </>,
    );
    for (const label of ["Successful", "Pending", "Failed", "Reversed"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
});
