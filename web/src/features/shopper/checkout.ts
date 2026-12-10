import { useSyncExternalStore } from "react";
import { apiRequest, getSessionUserId } from "@/features/auth/session";

export type CheckoutRecord = {
  id: number;
  userId: number;
  createdAt: string;
  deliveryAddress: string;
  deliveryPhone: string;
  total: number;
  orders: {
    id: number;
    status: string;
    deliveredAt?: string | null;
    subtotal: number;
    vendor: { id: number; businessName: string };
    items: {
      id: number;
      productId: number;
      productName: string;
      unit: string;
      quantity: number;
      unitPrice: number;
    }[];
  }[];
};
function number(value: unknown) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    String(value).trim() === "" ||
    !Number.isFinite(Number(value)) ||
    Number(value) < 0
  )
    throw new Error("The order response could not be read.");
  return Number(value);
}
const id = (value: unknown) => Number.isSafeInteger(value) && Number(value) > 0;
export function readCheckout(value: unknown): CheckoutRecord {
  const row = value as CheckoutRecord;
  if (
    !row ||
    !id(row.id) ||
    !id(row.userId) ||
    typeof row.createdAt !== "string" ||
    !Number.isFinite(Date.parse(row.createdAt)) ||
    typeof row.deliveryAddress !== "string" ||
    typeof row.deliveryPhone !== "string" ||
    !Array.isArray(row.orders) ||
    !row.orders.length
  )
    throw new Error("The order response could not be read.");
  return {
    ...row,
    total: number(row.total),
    orders: row.orders.map((order) => {
      if (
        !id(order.id) ||
        !order.vendor ||
        !id(order.vendor.id) ||
        typeof order.vendor.businessName !== "string" ||
        typeof order.status !== "string" ||
        !Array.isArray(order.items) ||
        !order.items.length
      )
        throw new Error("The order response could not be read.");
      return {
        ...order,
        subtotal: number(order.subtotal),
        items: order.items.map((item) => {
          if (
            !id(item.id) ||
            !id(item.productId) ||
            !id(item.quantity) ||
            typeof item.productName !== "string" ||
            typeof item.unit !== "string" ||
            !item.unit.trim()
          )
            throw new Error("The order response could not be read.");
          return { ...item, unitPrice: number(item.unitPrice) };
        }),
      };
    }),
  };
}
export async function fetchCheckout(checkoutId: number, signal: AbortSignal) {
  const owner = getSessionUserId();
  const record = readCheckout(
    await apiRequest<unknown>(`checkout/${checkoutId}`, undefined, signal),
  );
  if (record.id !== checkoutId || record.userId !== owner)
    throw new Error("The order response did not match this checkout.");
  return record;
}
export async function fetchCheckouts(signal?: AbortSignal) {
  const owner = getSessionUserId();
  const rows = await apiRequest<unknown>("checkout", undefined, signal);
  if (!Array.isArray(rows)) throw new Error("Your orders could not be read.");
  const records = rows.map(readCheckout);
  if (records.some((record) => record.userId !== owner))
    throw new Error("Your orders could not be read.");
  return records;
}

export type CheckoutAttempt = {
  attemptId: string;
  status: "pending" | "uncertain" | "confirmed";
  startedAt: string;
  checkoutId?: number;
};
const prefix = "chiro.checkout-attempt.v1.";
const snapshots = new Map<number, CheckoutAttempt | null>();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());
export function readAttempt(userId: number): CheckoutAttempt | null {
  if (snapshots.has(userId)) return snapshots.get(userId)!;
  let record: CheckoutAttempt | null = null;
  let raw: string | null;
  try {
    raw = localStorage.getItem(prefix + userId);
  } catch {
    snapshots.set(userId, null);
    return null;
  }
  try {
    if (raw) {
      const row = JSON.parse(raw);
      if (
        typeof row.attemptId !== "string" ||
        !["pending", "uncertain", "confirmed"].includes(row.status) ||
        typeof row.startedAt !== "string" ||
        (row.status === "confirmed" && !id(row.checkoutId))
      )
        throw new Error("Invalid checkout status");
      record = row;
    }
  } catch {
    record = { attemptId: "unreadable", status: "uncertain", startedAt: "" };
  }
  snapshots.set(userId, record);
  return record;
}
export function writeAttempt(userId: number, record: CheckoutAttempt | null) {
  try {
    if (record) localStorage.setItem(prefix + userId, JSON.stringify(record));
    else localStorage.removeItem(prefix + userId);
  } catch {
    throw new Error(
      "This browser could not save checkout status. Allow site storage before placing an order.",
    );
  }
  snapshots.set(userId, record);
  changed();
}
export function finishAttempt(userId: number, record: CheckoutAttempt) {
  try {
    writeAttempt(userId, record);
  } catch {
    snapshots.set(userId, record);
    changed();
  }
}
export function useCheckoutAttempt(userId: number) {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => readAttempt(userId),
    () => null,
  );
}
window.addEventListener("storage", (event) => {
  if (event.key === null || event.key.startsWith(prefix)) {
    snapshots.clear();
    changed();
  }
});
export async function withCheckoutLock<T>(
  userId: number,
  action: () => Promise<T>,
): Promise<T> {
  if (navigator.locks)
    return navigator.locks.request(
      `chiro-checkout-${userId}`,
      { ifAvailable: true },
      async (lock) => {
        if (!lock)
          throw new Error(
            "Another checkout is in progress. Check your orders before trying again.",
          );
        return action();
      },
    );
  // The persisted attempt is a reload guard. Server idempotency is still required across devices.
  return action();
}
export async function acknowledgeAttempt(
  userId: number,
  expectedAttemptId?: string,
  checkoutId?: number,
) {
  return withCheckoutLock(userId, async () => {
    if (getSessionUserId() !== userId)
      throw new Error("Your account changed. Please sign in again.");
    const current = readAttempt(userId);
    if (expectedAttemptId && current?.attemptId !== expectedAttemptId)
      throw new Error(
        "Your checkout status changed. Refresh this page before continuing.",
      );
    writeAttempt(
      userId,
      checkoutId && current
        ? { ...current, status: "confirmed", checkoutId }
        : null,
    );
  });
}

export const deliveryText = (input: {
  recipient: string;
  address: string;
  instructions: string;
}) =>
  [
    `Recipient: ${input.recipient.trim()}`,
    input.address.trim(),
    input.instructions.trim() ? `Directions: ${input.instructions.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n");
