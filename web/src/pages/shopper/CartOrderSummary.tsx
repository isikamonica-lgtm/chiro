import { ArrowRight, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { formatProductPrice } from "@/features/shopper/products";
import { cn } from "@/lib/utils";

export function CartOrderSummary({
  quantity,
  subtotal,
  checkoutEnabled = true,
}: {
  quantity: number;
  subtotal: number;
  checkoutEnabled?: boolean;
}) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  return (
    <aside
      aria-labelledby="cart-summary"
      className="sticky bottom-0 z-20 order-last -mx-4 max-h-[60dvh] overflow-y-auto border-t bg-card px-4 pt-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-lg sm:-mx-6 sm:px-6 lg:top-24 lg:bottom-auto lg:order-0 lg:mx-0 lg:max-h-none lg:overflow-visible lg:rounded-xl lg:border lg:p-5 lg:shadow-none"
    >
      <h2
        id="cart-summary"
        className="sr-only lg:not-sr-only lg:font-heading lg:text-xl lg:font-bold"
      >
        Order summary
      </h2>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 lg:block">
        <dl
          id="cart-summary-details"
          className={cn(
            "col-span-full space-y-2 pb-2 text-sm lg:mt-4 lg:block lg:pb-3",
            !detailsOpen && "hidden",
          )}
        >
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">Items</dt>
            <dd>{quantity}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">Delivery</dt>
            <dd className="text-right">
              {checkoutEnabled ? "Shown at checkout" : "Not included"}
            </dd>
          </div>
        </dl>
        <dl
          className="min-w-0 lg:flex lg:items-baseline lg:justify-between lg:gap-3 lg:border-t lg:pt-3"
          aria-live="polite"
        >
          <dt className="text-xs text-muted-foreground lg:text-sm lg:font-semibold lg:text-foreground">
            Cart subtotal
          </dt>
          <dd className="font-heading text-lg font-bold tabular-nums lg:text-right">
            {formatProductPrice(subtotal)}
          </dd>
        </dl>
        {checkoutEnabled ? (
          <Button
            asChild
            variant="marketplace"
            size="touch"
            className="px-3 lg:mt-4 lg:w-full"
            aria-describedby="cart-checkout-status"
          >
            <Link to="/checkout">
              Proceed to checkout <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button
            variant="marketplace"
            size="touch"
            disabled
            className="px-3 lg:mt-4 lg:w-full"
            aria-describedby="cart-checkout-status"
          >
            Proceed to checkout <ArrowRight aria-hidden="true" />
          </Button>
        )}
        <div className="col-span-full flex min-w-0 items-center justify-between gap-2 lg:mt-2">
          <p
            id="cart-checkout-status"
            className="text-xs text-muted-foreground"
          >
            {checkoutEnabled
              ? "Delivery details are next."
              : "Checkout is not available yet. Your cart is saved."}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="touch"
            className="-mr-2 px-2 lg:hidden"
            aria-expanded={detailsOpen}
            aria-controls="cart-summary-details"
            onClick={() => setDetailsOpen((open) => !open)}
          >
            {detailsOpen ? "Hide details" : "Details"}
            <ChevronUp
              aria-hidden="true"
              className={cn(
                "motion-safe:transition-transform",
                detailsOpen && "rotate-180",
              )}
            />
          </Button>
        </div>
      </div>
    </aside>
  );
}
