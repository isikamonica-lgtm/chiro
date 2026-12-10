import { useEffect, useSyncExternalStore } from "react";
import {
  apiRequest,
  ApiError,
  getSessionUserId,
  useSession,
} from "@/features/auth/session";
import { liveProductImage, type LiveProduct } from "./live-products";
import { rememberPlacedCheckout } from "./order-updates";
import { invalidatePublicProducts } from "./public-catalogue-cache";
import {
  readAttempt,
  writeAttempt,
  finishAttempt,
  withCheckoutLock,
  readCheckout,
  type CheckoutAttempt,
} from "./checkout";

export type LiveCartLine = {
  id: number;
  productId: number;
  vendorId: number;
  vendorName: string;
  name: string;
  quantity: number;
  stock: number;
  unitPrice: number;
  lineTotal: number;
  unit: string;
  image?: LiveProduct["image"];
  unavailable: boolean;
};
type CartState = {
  owner: string | null;
  status: "idle" | "loading" | "ready" | "error";
  lines: readonly LiveCartLine[];
  total: number;
  busy: boolean;
  error: string;
};
const empty: CartState = {
  owner: null,
  status: "idle",
  lines: [],
  total: 0,
  busy: false,
  error: "",
};
let state = empty;
let controller: AbortController | undefined;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
function publish(next: CartState) {
  state = next;
  listeners.forEach((listener) => listener());
}
const message = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Your cart could not be updated. Please try again.";
const positiveId = (value: unknown): value is number =>
  Number.isSafeInteger(value) && Number(value) > 0;
const amount = (value: unknown) => {
  if (
    (typeof value !== "string" && typeof value !== "number") ||
    String(value).trim() === "" ||
    !Number.isFinite(Number(value)) ||
    Number(value) < 0
  )
    throw new Error(
      "The cart response could not be read. Please refresh your cart.",
    );
  return Number(value);
};
function readResponse(value: unknown) {
  const row = value as {
    vendors?: { vendorId: number; vendorName: string; items: unknown[] }[];
    total?: unknown;
  } | null;
  if (!row || !Array.isArray(row.vendors))
    throw new Error(
      "The cart response could not be read. Please refresh your cart.",
    );
  const ids = new Set<number>();
  const products = new Set<number>();
  const lines = row.vendors.flatMap((vendor) => {
    if (
      !positiveId(vendor.vendorId) ||
      typeof vendor.vendorName !== "string" ||
      !Array.isArray(vendor.items)
    )
      throw new Error("The cart response could not be read.");
    return vendor.items.map((value) => {
      const item = value as Record<string, unknown>;
      if (
        !item ||
        !positiveId(item.id) ||
        !positiveId(item.productId) ||
        typeof item.name !== "string" ||
        typeof item.unit !== "string" ||
        !item.unit.trim() ||
        (item.imageUrl !== null && typeof item.imageUrl !== "string") ||
        !positiveId(item.quantity) ||
        !Number.isSafeInteger(item.stock) ||
        Number(item.stock) < 0 ||
        ids.has(item.id) ||
        products.has(item.productId)
      )
        throw new Error(
          "The cart response could not be read. Please refresh your cart.",
        );
      ids.add(item.id);
      products.add(item.productId);
      return {
        id: item.id,
        productId: item.productId,
        vendorId: vendor.vendorId,
        vendorName: vendor.vendorName,
        name: item.name,
        quantity: item.quantity,
        stock: Number(item.stock),
        unitPrice: amount(item.unitPrice),
        lineTotal: amount(item.lineTotal),
        unit: item.unit.trim(),
        image: liveProductImage(item.imageUrl),
        unavailable: Number(item.stock) === 0,
      } satisfies LiveCartLine;
    });
  });
  return { lines, total: amount(row.total) };
}
async function refresh(owner: string) {
  if (state.owner !== owner || state.busy) return;
  controller?.abort();
  const request = new AbortController();
  controller = request;
  publish({ ...state, status: "loading", error: "" });
  try {
    const response = await apiRequest<unknown>(
      "cart",
      undefined,
      request.signal,
    );
    const cart = readResponse(response);
    if (!request.signal.aborted && state.owner === owner)
      publish({ ...state, ...cart, status: "ready", error: "" });
  } catch (error) {
    if (!request.signal.aborted && state.owner === owner)
      publish({ ...state, status: "error", error: message(error) });
  }
}
function activate(owner: string | null) {
  if (state.owner === owner) return;
  controller?.abort();
  publish({ ...empty, owner });
  if (owner) void refresh(owner);
}
export function refreshCurrentCart() {
  return state.owner ? refresh(state.owner) : Promise.resolve();
}
function notify(text: string) {
  window.dispatchEvent(
    new CustomEvent("chiro:cart-notification", { detail: text }),
  );
}
async function mutate(
  owner: string,
  path: string,
  body: object | undefined,
  method: "PATCH" | "DELETE" | undefined,
  notification: string,
) {
  if (state.owner !== owner || state.busy || state.status !== "ready")
    return false;
  const userId = getSessionUserId();
  if (!userId || !owner.startsWith(`${userId}:`)) return false;
  controller?.abort();
  const request = new AbortController();
  controller = request;
  publish({ ...state, busy: true, error: "" });
  try {
    const response = await apiRequest<unknown>(
      path,
      body,
      request.signal,
      method,
    );
    const cart = readResponse(response);
    if (
      request.signal.aborted ||
      state.owner !== owner ||
      getSessionUserId() !== userId
    )
      return false;
    publish({ ...state, ...cart, status: "ready", busy: false, error: "" });
    notify(notification);
    try {
      localStorage.setItem(
        "chiro.live-cart.changed.v1",
        JSON.stringify({ userId, nonce: crypto.randomUUID() }),
      );
    } catch {
      /* API persistence does not depend on browser storage. */
    }
    return true;
  } catch (error) {
    if (
      !request.signal.aborted &&
      state.owner === owner &&
      getSessionUserId() === userId
    ) {
      const text = message(error);
      // A timed-out mutation may have reached the server. Re-read before allowing a retry.
      publish({ ...state, busy: false, status: "error", error: text });
      notify(text);
    }
    return false;
  }
}
export function useLiveCart() {
  const session = useSession();
  const owner =
    session?.user.role === "CONSUMER"
      ? `${session.user.id}:${session.accessToken}`
      : null;
  const snapshot = useSyncExternalStore(
    subscribe,
    () => state,
    () => empty,
  );
  useEffect(() => {
    activate(owner);
  }, [owner]);
  const current = owner && snapshot.owner === owner ? snapshot : empty;
  return {
    ...current,
    buyer: !!owner,
    status:
      owner && snapshot.owner !== owner ? ("loading" as const) : current.status,
    refresh: () => (owner ? refresh(owner) : Promise.resolve()),
    add: (productId: number, quantity = 1) =>
      owner && positiveId(productId) && positiveId(quantity)
        ? mutate(
            owner,
            "cart/items",
            { productId, quantity },
            undefined,
            "Product added to cart",
          )
        : Promise.resolve(false),
    update: (line: LiveCartLine, quantity: number) =>
      owner && positiveId(quantity) && quantity <= line.stock
        ? mutate(
            owner,
            `cart/items/${line.id}`,
            { quantity },
            "PATCH",
            quantity > line.quantity
              ? "Product added to cart"
              : "Cart quantity updated",
          )
        : Promise.resolve(false),
    remove: (line: LiveCartLine) =>
      owner
        ? mutate(
            owner,
            `cart/items/${line.id}`,
            undefined,
            "DELETE",
            "Product removed from cart",
          )
        : Promise.resolve(false),
    checkout: (
      review: string,
      delivery: { deliveryAddress: string; deliveryPhone: string },
    ) => {
      if (!owner)
        return Promise.reject(
          new Error("Please sign in with a buyer account."),
        );
      return submitCheckout(owner, review, delivery);
    },
  };
}

export function cartSignature(cart: {
  lines: readonly LiveCartLine[];
  total: number;
}) {
  return JSON.stringify([
    cart.total,
    [...cart.lines]
      .sort((a, b) => a.productId - b.productId)
      .map((line) => [
        line.productId,
        line.vendorId,
        line.name,
        line.unit,
        line.quantity,
        line.unitPrice,
        line.lineTotal,
      ]),
  ]);
}
async function submitCheckout(
  owner: string,
  review: string,
  delivery: { deliveryAddress: string; deliveryPhone: string },
) {
  const userId = getSessionUserId();
  if (
    !userId ||
    state.owner !== owner ||
    state.status !== "ready" ||
    state.busy
  )
    throw new Error("Wait for your cart to finish updating.");
  controller?.abort();
  const request = new AbortController();
  controller = request;
  publish({ ...state, busy: true, error: "" });
  let attempt: CheckoutAttempt | undefined;
  let postStarted = false;
  try {
    return await withCheckoutLock(userId, async () => {
      const previous = readAttempt(userId);
      if (previous && previous.status !== "confirmed")
        throw new Error(
          "Check the status of your earlier checkout before placing another order.",
        );
      const fresh = readResponse(
        await apiRequest<unknown>("cart", undefined, request.signal),
      );
      if (
        state.owner !== owner ||
        getSessionUserId() !== userId ||
        request.signal.aborted
      )
        throw new Error("Your account changed. Please sign in again.");
      publish({ ...state, ...fresh });
      if (
        !fresh.lines.length ||
        fresh.lines.some(
          (line) => line.quantity > line.stock || line.stock === 0,
        )
      )
        throw new Error(
          "Your cart is empty or some quantities are no longer available. Update your cart before continuing.",
        );
      if (cartSignature(fresh) !== review)
        throw new Error(
          "Your cart changed. Review the updated items and total before placing your order.",
        );
      attempt = {
        attemptId: crypto.randomUUID(),
        status: "pending",
        startedAt: new Date().toISOString(),
      };
      writeAttempt(userId, attempt);
      postStarted = true;
      const record = readCheckout(
        await apiRequest<unknown>("checkout", delivery, request.signal),
      );
      if (record.userId !== userId)
        throw new Error(
          "The order response could not be confirmed for your account.",
        );
      finishAttempt(userId, {
        ...attempt,
        status: "confirmed",
        checkoutId: record.id,
      });
      if (state.owner === owner && getSessionUserId() === userId) {
        publish({
          ...state,
          lines: [],
          total: 0,
          busy: false,
          status: "ready",
          error: "",
        });
        rememberPlacedCheckout(record);
        invalidatePublicProducts();
        try {
          localStorage.setItem(
            "chiro.live-cart.changed.v1",
            JSON.stringify({ userId, nonce: crypto.randomUUID() }),
          );
        } catch {
          /* Server cart was cleared. */
        }
      }
      return record;
    });
  } catch (error) {
    const rejected =
      error instanceof ApiError &&
      [400, 401, 403, 404, 409, 422, 429].includes(error.status);
    if (attempt) {
      if (!postStarted || rejected) {
        try {
          writeAttempt(userId, null);
        } catch {
          /* Keep a conservative recovery guard. */
        }
      } else finishAttempt(userId, { ...attempt, status: "uncertain" });
    }
    if (state.owner === owner && getSessionUserId() === userId)
      publish({
        ...state,
        busy: false,
        status: "error",
        error: message(error),
      });
    throw error;
  }
}
window.addEventListener("storage", (event) => {
  if (event.key !== "chiro.live-cart.changed.v1" || !state.owner) return;
  try {
    if (JSON.parse(event.newValue ?? "null")?.userId === getSessionUserId())
      void refresh(state.owner);
  } catch {
    /* Ignore unrelated browser data. */
  }
});
window.addEventListener("focus", () => {
  if (state.owner) void refresh(state.owner);
});

export function measuredQuantity(unit: string | undefined, count: number) {
  const match = unit?.trim().match(/^(\d+(?:\.\d+)?)?\s*(kg|g|ml|l)$/i);
  if (!match) return null;
  const size = Number(match[1] ?? 1),
    kind = match[2].toLowerCase();
  if (!Number.isFinite(size) || size <= 0) return null;
  const total = Math.round(size * count * 1000) / 1000;
  if (kind === "g" && total >= 1000)
    return `${Number((total / 1000).toFixed(3))} kg`;
  if (kind === "ml" && total >= 1000)
    return `${Number((total / 1000).toFixed(3))} L`;
  return `${total} ${kind === "l" ? "L" : kind}`;
}
