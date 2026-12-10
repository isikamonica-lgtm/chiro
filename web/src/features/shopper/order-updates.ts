import { useSyncExternalStore } from "react";
import { getSessionUserId, useSession } from "@/features/auth/session";
import type { CheckoutRecord } from "./checkout";

type Updates = { version: number; confirmed: readonly CheckoutRecord[] };
const empty: Updates = { version: 0, confirmed: [] };
const accounts = new Map<number, Updates>();
const listeners = new Set<() => void>();
const storageKey = "chiro.orders.changed.v1";
const notify = () => listeners.forEach((listener) => listener());

// Only validated, server-confirmed receipts enter this in-memory account cache.
// No order contents, addresses or tokens are written to browser notifications.
export function rememberPlacedCheckout(record: CheckoutRecord) {
  if (record.userId !== getSessionUserId()) return;
  const current = accounts.get(record.userId) ?? empty;
  if (current.confirmed.some((item) => item.id === record.id)) return;
  accounts.set(record.userId, {
    version: current.version + 1,
    confirmed: [record, ...current.confirmed].slice(0, 20),
  });
  notify();
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ userId: record.userId, nonce: crypto.randomUUID() }),
    );
  } catch {
    // Same-tab synchronization still works when browser notifications are unavailable.
  }
}

export function useOrderUpdates() {
  const session = useSession();
  const userId = session?.user.id;
  const snapshot = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => (userId ? (accounts.get(userId) ?? empty) : empty),
    () => empty,
  );
  return { ...snapshot, userId };
}

window.addEventListener("storage", (event) => {
  if (event.key !== storageKey || !event.newValue) return;
  try {
    const { userId } = JSON.parse(event.newValue);
    if (!Number.isSafeInteger(userId) || userId !== getSessionUserId()) return;
    const current = accounts.get(userId) ?? empty;
    accounts.set(userId, { ...current, version: current.version + 1 });
    notify();
  } catch {
    // Ignore malformed or unrelated browser notifications.
  }
});
