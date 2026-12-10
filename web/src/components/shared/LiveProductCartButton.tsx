import { Check, LoaderCircle, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/session";
import { useLiveCart } from "@/features/shopper/live-cart";
import type { ProductSummary } from "@/features/shopper/products";
import { cn } from "@/lib/utils";

export function LiveProductCartButton({
  product,
  tabIndex,
  showLabel = false,
  className,
  quantity = 1,
}: {
  product: ProductSummary;
  tabIndex?: number;
  showLabel?: boolean;
  className?: string;
  quantity?: number;
}) {
  const cart = useLiveCart();
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [adding, setAdding] = useState(false);
  const line = cart.lines.find((item) => item.productId === product.apiId);
  const remaining = Math.max(
    0,
    Math.min(
      line?.stock ?? Infinity,
      (product as { availableQuantity?: number }).availableQuantity ?? Infinity,
    ) - (line?.quantity ?? 0),
  );
  const blockedRole = !!session && !cart.buyer;
  const label = adding
    ? "Adding…"
    : !product.inStock
      ? "Out of stock"
      : blockedRole
        ? "Buyer account required"
        : cart.status === "loading" || cart.busy
          ? "Updating cart…"
          : cart.status === "error"
            ? "Retry cart"
            : quantity > remaining
              ? "Stock limit reached"
              : line
                ? "Add another"
                : "Add to cart";
  const disabled =
    adding ||
    !product.inStock ||
    blockedRole ||
    cart.busy ||
    cart.status === "loading" ||
    quantity > remaining;
  return (
    <>
      <Button
        type="button"
        variant="marketplace"
        size={showLabel ? "touch" : "touch-icon"}
        tabIndex={tabIndex}
        disabled={disabled}
        aria-busy={adding}
        aria-label={`${label}: ${product.name}`}
        title={adding ? label : line ? `${line.quantity} in cart` : label}
        className={cn(
          "relative z-10",
          showLabel && "h-auto min-h-11 whitespace-normal",
          className,
        )}
        onClick={async () => {
          if (!session) {
            navigate(
              "/sign-in?returnTo=" +
                encodeURIComponent(location.pathname + location.search),
            );
            return;
          }
          if (cart.status === "error") {
            await cart.refresh();
            return;
          }
          if (product.apiId) {
            setAdding(true);
            try {
              await cart.add(product.apiId, quantity);
            } finally {
              setAdding(false);
            }
          }
        }}
      >
        {adding ? (
          <LoaderCircle
            aria-hidden="true"
            className="size-4 motion-safe:animate-spin"
          />
        ) : line ? (
          <Check aria-hidden="true" className="size-4" />
        ) : (
          <ShoppingCart aria-hidden="true" className="size-4" />
        )}
        {showLabel && label}
      </Button>
      <span role="status" className="sr-only">
        {adding ? `Adding ${product.name} to cart` : ""}
      </span>
    </>
  );
}
