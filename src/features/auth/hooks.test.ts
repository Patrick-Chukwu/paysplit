import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiSignupResponse } from "@/test/fixtures/auth";
import { useResendCooldown } from "./hooks";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useResendCooldown", () => {
  it("starts from the signup response's resendAvailableInSeconds", () => {
    const { result } = renderHook(() => useResendCooldown(apiSignupResponse.resendAvailableInSeconds));
    expect(result.current).toMatchObject({ secondsLeft: 60, canResend: false });
  });

  it("counts down and allows a resend at zero", () => {
    const { result } = renderHook(() => useResendCooldown(3));
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.secondsLeft).toBe(2);
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current).toMatchObject({ secondsLeft: 0, canResend: true });
  });

  it("restarts after a resend", () => {
    const { result } = renderHook(() => useResendCooldown(0));
    expect(result.current.canResend).toBe(true);
    act(() => result.current.restart(30));
    expect(result.current).toMatchObject({ secondsLeft: 30, canResend: false });
  });
});
