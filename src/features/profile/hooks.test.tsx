import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { queryKeys } from "@/lib/query-keys";
import { apiNotificationPreferences } from "@/test/fixtures/profile";
import { useUpdateNotificationPreference } from "./hooks";
import type { NotificationPreferences } from "./schemas";

const URL = `${window.location.origin}/api/proxy/users/me/notification-preferences`;
const server = setupServer(http.get(URL, () => HttpResponse.json(apiNotificationPreferences)));

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(queryKeys.profile.notificationPreferences(), apiNotificationPreferences);
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useUpdateNotificationPreference(), { wrapper });
  const smsSplit = () => queryClient.getQueryData<NotificationPreferences>(queryKeys.profile.notificationPreferences())?.preferences.sms.splitCompleted;
  return { result, smsSplit };
}

describe("useUpdateNotificationPreference", () => {
  it("sends only the changed switch and shows it at once", async () => {
    let sent: unknown;
    let release = () => {};
    server.use(
      http.put(URL, async ({ request }) => {
        sent = await request.json();
        await new Promise<void>((resolve) => (release = resolve));
        return HttpResponse.json(apiNotificationPreferences);
      }),
    );
    const { result, smsSplit } = setup();

    act(() => result.current.mutate({ channel: "sms", topic: "splitCompleted", enabled: true }));

    await waitFor(() => expect(smsSplit()).toBe(true));
    await waitFor(() => expect(sent).toEqual({ sms: { splitCompleted: true } }));
    release();
  });

  it("puts the switch back when the save fails", async () => {
    server.use(http.put(URL, () => HttpResponse.json({ message: "boom", error: "Internal Server Error", statusCode: 500 }, { status: 500 })));
    const { result, smsSplit } = setup();

    act(() => result.current.mutate({ channel: "sms", topic: "splitCompleted", enabled: true }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(smsSplit()).toBe(false);
  });
});
