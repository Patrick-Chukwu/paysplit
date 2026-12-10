import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { queryKeys } from "@/lib/query-keys";
import type { NotificationList } from "./api";
import { useMarkAllNotificationsRead } from "./hooks";

const PROXY = `${window.location.origin}/api/proxy`;
const list = (unreadCount: number): NotificationList => ({ data: [], pagination: { total: 3, page: 1, limit: 20, pages: 1 }, unreadCount });
const server = setupServer(
  http.get(`${PROXY}/notifications`, () => HttpResponse.json(list(0))),
  http.get(`${PROXY}/dashboard/summary`, () => HttpResponse.json({})),
);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const BELL_KEY = queryKeys.notifications.list({ page: 1, limit: 1 });
const PAGE_KEY = queryKeys.notifications.list({ page: 1, limit: 20 });

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(BELL_KEY, list(3));
  queryClient.setQueryData(PAGE_KEY, list(3));
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useMarkAllNotificationsRead(), { wrapper });
  const unread = (key: readonly unknown[]) => queryClient.getQueryData<NotificationList>(key)?.unreadCount;
  return { result, unread };
}

describe("useMarkAllNotificationsRead", () => {
  it("zeroes every cached unread count before the API answers", async () => {
    let release = () => {};
    server.use(
      http.post(`${PROXY}/notifications/read-all`, async () => {
        await new Promise<void>((resolve) => (release = resolve));
        return HttpResponse.json({});
      }),
    );
    const { result, unread } = setup();

    act(() => result.current.mutate());

    await waitFor(() => expect(unread(BELL_KEY)).toBe(0));
    expect(unread(PAGE_KEY)).toBe(0);
    release();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it("restores the counts when the request fails", async () => {
    server.use(
      http.post(`${PROXY}/notifications/read-all`, () => HttpResponse.json({ message: "boom", error: "Internal Server Error", statusCode: 500 }, { status: 500 })),
      // Hold the refetch after the failure so the test sees the rollback rather than fresh data.
      http.get(`${PROXY}/notifications`, () => new Promise(() => {})),
    );
    const { result, unread } = setup();

    act(() => result.current.mutate());

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(unread(BELL_KEY)).toBe(3);
    expect(unread(PAGE_KEY)).toBe(3);
  });
});
