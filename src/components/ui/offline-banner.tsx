"use client";

import { WifiOffIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/**
 * Tells the user when the browser goes offline. Queries pause while offline
 * and resume on reconnect, so without this a page would just keep loading.
 * The status region is always present so the change is announced.
 */
export function OfflineBanner() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  return (
    <div role="status" className="print:hidden">
      {online ? null : (
        <p className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-black px-4 py-2 text-sm text-white">
          <WifiOffIcon aria-hidden="true" className="size-4" />
          You are offline. We will reconnect and refresh your data when your connection is back.
        </p>
      )}
    </div>
  );
}
