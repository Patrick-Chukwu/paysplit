import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_FILTERS } from "../filters";
import { TransactionFiltersBar } from "./transaction-filters";

afterEach(() => {
  vi.useRealTimers();
});

describe("TransactionFiltersBar", () => {
  it("applies search once typing pauses, not on every keystroke", async () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(<TransactionFiltersBar filters={DEFAULT_FILTERS} onChange={onChange} />);
    const search = screen.getByLabelText("Search transactions");

    for (const value of ["r", "re", "ren", "rent"]) {
      fireEvent.change(search, { target: { value } });
      await act(() => vi.advanceTimersByTimeAsync(100));
    }
    expect(onChange).not.toHaveBeenCalled();

    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ search: "rent" });
  });

  it("applies the type at once and marks the chosen one as pressed", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TransactionFiltersBar filters={{ ...DEFAULT_FILTERS, type: "wallet" }} onChange={onChange} />);

    expect(screen.getByRole("button", { name: "Wallets" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Salary" }));
    expect(onChange).toHaveBeenCalledWith({ type: "salary" });
  });

  it("offers to clear filters only when some are set", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<TransactionFiltersBar filters={DEFAULT_FILTERS} onChange={onChange} />);
    expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();

    rerender(<TransactionFiltersBar filters={{ ...DEFAULT_FILTERS, status: "failed", limit: 20 }} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_FILTERS, limit: 20 });
  });
});
