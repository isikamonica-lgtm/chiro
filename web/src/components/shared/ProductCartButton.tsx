import { Check, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  addCartItem,
  getCartQuantityLimit,
  useCart,
} from "@/features/shopper/cart";
import { findProduct, type ProductSummary } from "@/features/shopper/products";
import { getProductSizes } from "@/features/shopper/purchase";
import { LiveProductCartButton } from "./LiveProductCartButton";
import { cn } from "@/lib/utils";
import { useSession } from "@/features/auth/session";

type Props = {
  product: ProductSummary;
  onAddToCart?: (productId: string) => void;
  tabIndex?: number;
  showLabel?: boolean;
  className?: string;
};
export function ProductCartButton(props: Props) {
  return props.product.source === "live" ? (
    <LiveProductCartButton {...props} />
  ) : (
    <SampleProductCartButton {...props} />
  );
}

function SampleProductCartButton({
  product,
  onAddToCart,
  tabIndex,
  showLabel = false,
  className,
}: Props) {
  const session = useSession();
  const cart = useCart();
  const listing = findProduct(product.id);
  const size = listing ? getProductSizes(listing)?.[0] : undefined;
  const sizeId = size?.id ?? null;
  const quantity =
    cart.find((item) => item.productId === product.id && item.sizeId === sizeId)
      ?.quantity ?? 0;
  const maximum = listing ? getCartQuantityLimit(cart, listing, size) : 0;
  const unavailable =
    !!session || !product.inStock || (!onAddToCart && quantity >= maximum);
  const label = session
    ? "Demo product"
    : !product.inStock
      ? "Out of stock"
      : unavailable
        ? "Limit reached"
        : quantity > 0
          ? "Add another"
          : "Add to cart";
  return (
    <Button
      type="button"
      variant="marketplace"
      size={showLabel ? "touch" : "touch-icon"}
      tabIndex={tabIndex}
      disabled={unavailable}
      title={quantity > 0 ? `${quantity} in cart` : undefined}
      aria-label={
        unavailable
          ? `${product.name}: ${label}`
          : `Add ${product.name}${size ? ", " + size.label : ""} to cart`
      }
      className={cn("relative z-10", className)}
      onClick={() =>
        onAddToCart
          ? onAddToCart(product.id)
          : addCartItem({ productId: product.id, sizeId, quantity: 1 })
      }
    >
      {quantity > 0 ? (
        <Check aria-hidden="true" className="size-4" />
      ) : (
        <ShoppingCart aria-hidden="true" className="size-4" />
      )}
      {showLabel && label}
    </Button>
  );
}
