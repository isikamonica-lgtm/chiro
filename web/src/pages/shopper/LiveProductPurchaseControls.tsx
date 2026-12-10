import { useState } from "react";
import { Button } from "@/components/ui/button";
import { LiveProductCartButton } from "@/components/shared/LiveProductCartButton";
import { measuredQuantity, useLiveCart } from "@/features/shopper/live-cart";
import type { LiveProduct } from "@/features/shopper/live-products";
import { QuantityStepper } from "./QuantityStepper";
import { formatProductPrice } from "@/features/shopper/products";

export function LiveProductPurchaseControls({
  product,
}: {
  product: LiveProduct;
}) {
  const cart = useLiveCart();
  const [amount, setAmount] = useState(1);
  const line = cart.lines.find((item) => item.productId === product.apiId);
  const maximum = Math.min(
    product.availableQuantity ?? 0,
    line?.stock ?? Infinity,
  );
  const measured = measuredQuantity(product.unit, 1);
  if (line)
    return (
      <div className="space-y-3">
        <p className="text-sm font-semibold">In your cart</p>
        {cart.error && (
          <p role="alert" className="text-sm text-destructive">
            {cart.error}{" "}
            <Button variant="link" onClick={() => void cart.refresh()}>
              Refresh cart
            </Button>
          </p>
        )}
        <QuantityStepper
          quantity={line.quantity}
          maximum={Math.max(0, maximum)}
          minimum={0}
          commitOnBlur
          disabled={cart.busy || cart.status !== "ready"}
          label={`Quantity for ${product.name}`}
          onChange={(quantity) => {
            if (quantity === line.quantity) return;
            void (quantity === 0
              ? cart.remove(line)
              : cart.update(line, quantity));
          }}
        />
        <p className="text-sm text-muted-foreground">
          {measuredQuantity(product.unit, line.quantity)
            ? `${measuredQuantity(product.unit, line.quantity)} — `
            : ""}
          {line.quantity} × {product.unit}
        </p>
        <p className="text-sm font-semibold">
          Subtotal {formatProductPrice(line.lineTotal)}
        </p>
        {line.quantity > maximum && (
          <p role="alert" className="text-sm text-destructive">
            Stock has changed. Reduce the quantity or remove this product.
          </p>
        )}
      </div>
    );
  return (
    <div className="space-y-3">
      {measured && product.inStock && (
        <fieldset disabled={cart.busy} className="space-y-2">
          <legend className="text-sm font-semibold">Choose amount</legend>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 4, 6].map((units) => (
              <Button
                key={units}
                size="touch"
                variant={amount === units ? "secondary" : "outline"}
                aria-pressed={amount === units}
                disabled={units > maximum}
                onClick={() => setAmount(units)}
              >
                {measuredQuantity(product.unit, units)}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {amount} × {product.unit}. The quantity controls count this selling
            unit.
          </p>
        </fieldset>
      )}
      <LiveProductCartButton
        product={product}
        quantity={amount}
        showLabel
        className="w-full"
      />
      {product.inStock && (
        <p className="text-sm font-semibold">
          Selected amount total{" "}
          {formatProductPrice(Math.round(product.price * amount * 100) / 100)}
        </p>
      )}
    </div>
  );
}
