import { useSyncExternalStore } from "react";
import { getSessionUserId, useSession } from "@/features/auth/session";
import { findProduct, type SampleProduct } from "./products";
import {
  calculateSubtotal,
  getProductSizes,
  getQuantityLimit,
  type PackOption,
} from "./purchase";

export type CartItem = {
  productId: string;
  sizeId: string | null;
  quantity: number;
};

const storageKey = "chiro.shopper-cart.v1";
const emptyCart: readonly CartItem[] = [];
const listeners = new Set<() => void>();

export function cartItemKey({
  productId,
  sizeId,
}: Pick<CartItem, "productId" | "sizeId">) {
  return JSON.stringify([productId, sizeId]);
}

export function getCartItemSelection({
  productId,
  sizeId,
}: Pick<CartItem, "productId" | "sizeId">) {
  const product = findProduct(productId);
  if (!product || product.source === "live") return undefined;
  const sizes = getProductSizes(product);
  if (!sizes) return sizeId === null ? { product, size: undefined } : undefined;
  const size = sizes.find((option) => option.id === sizeId);
  return size ? { product, size } : undefined;
}

function readCart(raw: string | null): readonly CartItem[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(value)) return emptyCart;
    const items = new Map<string, CartItem>();
    for (const item of value) {
      if (
        item &&
        typeof item.productId === "string" &&
        (item.sizeId === null || typeof item.sizeId === "string") &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity > 0 &&
        getCartItemSelection(item)
      ) {
        const saved = {
          productId: item.productId,
          sizeId: item.sizeId,
          quantity: item.quantity,
        };
        items.set(cartItemKey(saved), saved);
      }
    }
    return [...items.values()];
  } catch {
    return emptyCart;
  }
}

function loadCart() {
  try {
    return readCart(window.localStorage.getItem(storageKey));
  } catch {
    return emptyCart;
  }
}

let cart = loadCart();

function publish(items: readonly CartItem[]) {
  cart = items;
  listeners.forEach((listener) => listener());
}

function save(items: readonly CartItem[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    // Keep the cart available for this visit when local storage is unavailable.
  }
  publish(items);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (
      event.storageArea === window.localStorage &&
      (event.key === storageKey || event.key === null)
    ) {
      publish(readCart(event.newValue));
    }
  });
}

export function useCart() {
  const session = useSession();
  const items = useSyncExternalStore(
    subscribe,
    () => cart,
    () => emptyCart,
  );
  return session ? emptyCart : items;
}

export function getCartQuantityLimit(
  items: readonly CartItem[],
  product: SampleProduct,
  size?: PackOption,
) {
  if (!product.inStock) return 0;

  if (
    size &&
    (product.purchase?.kind === "weight" ||
      product.purchase?.kind === "volume") &&
    (product.availableQuantity !== undefined ||
      product.maxPerOrder !== undefined)
  ) {
    const otherAmount = items.reduce((total, item) => {
      if (item.productId !== product.id || item.sizeId === size.id)
        return total;
      return total + Number(item.sizeId) * item.quantity;
    }, 0);
    const stock =
      product.availableQuantity === undefined
        ? undefined
        : product.availableQuantity - otherAmount;
    const limit =
      product.maxPerOrder === undefined
        ? undefined
        : product.maxPerOrder - otherAmount;
    return Math.max(
      0,
      Math.floor(getQuantityLimit(stock, limit) / Number(size.id)),
    );
  }

  return getQuantityLimit(
    size ? size.availableQuantity : product.availableQuantity,
    size ? size.maxPerOrder : product.maxPerOrder,
  );
}

export function addCartItem(item: CartItem) {
  if (getSessionUserId() !== undefined) {
    window.dispatchEvent(
      new CustomEvent("chiro:cart-notification", {
        detail: "This is a demo product. Choose a live listing from Shop.",
      }),
    );
    return { added: false as const, remaining: 0 };
  }
  const selection = getCartItemSelection(item);
  const key = cartItemKey(item);
  const existing =
    cart.find((entry) => cartItemKey(entry) === key)?.quantity ?? 0;
  const remaining = selection
    ? Math.max(
        0,
        getCartQuantityLimit(cart, selection.product, selection.size) -
          existing,
      )
    : 0;

  if (
    !Number.isSafeInteger(item.quantity) ||
    item.quantity < 1 ||
    item.quantity > remaining
  ) {
    return { added: false as const, remaining };
  }

  save(
    existing
      ? cart.map((entry) =>
          cartItemKey(entry) === key
            ? { ...entry, quantity: existing + item.quantity }
            : entry,
        )
      : [...cart, item],
  );
  window.dispatchEvent(
    new CustomEvent("chiro:cart-notification", {
      detail: "Product added to cart",
    }),
  );
  return { added: true as const };
}

export function updateCartItem(item: CartItem, quantity: number) {
  if (getSessionUserId() !== undefined) return;
  const selection = getCartItemSelection(item);
  if (
    !selection ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > getCartQuantityLimit(cart, selection.product, selection.size)
  )
    return;
  const key = cartItemKey(item);
  const existing = cart.find((entry) => cartItemKey(entry) === key);
  if (!existing || quantity === existing.quantity) return;
  save(
    cart.map((entry) =>
      cartItemKey(entry) === key ? { ...entry, quantity } : entry,
    ),
  );
  if (quantity > existing.quantity) {
    window.dispatchEvent(
      new CustomEvent("chiro:cart-notification", {
        detail: "Product added to cart",
      }),
    );
  }
}

export function removeCartItem(item: CartItem) {
  if (getSessionUserId() !== undefined) return;
  const key = cartItemKey(item);
  if (!cart.some((entry) => cartItemKey(entry) === key)) return;
  save(cart.filter((entry) => cartItemKey(entry) !== key));
  window.dispatchEvent(
    new CustomEvent("chiro:cart-notification", {
      detail: "Product removed from cart",
    }),
  );
}

export function getCartLines(items: readonly CartItem[]) {
  return items.flatMap((item) => {
    const selection = getCartItemSelection(item);
    if (!selection) return [];
    const price = selection.size?.price ?? selection.product.price;
    return [
      {
        item,
        ...selection,
        price,
        total: calculateSubtotal(price, item.quantity, 1),
      },
    ];
  });
}
