import { ArrowLeft, ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { ProductPhoto } from "@/components/shared/ProductPhoto";
import { RoutePending } from "@/components/shared/AppExperience";
import { measuredQuantity, useLiveCart } from "@/features/shopper/live-cart";
import { formatProductPrice } from "@/features/shopper/products";
import { CartOrderSummary } from "./CartOrderSummary";
import { QuantityStepper } from "./QuantityStepper";
import { RecentFinds } from "./RecentFinds";

export function LiveCartPage() {
  const cart = useLiveCart();
  const quantity = cart.lines.reduce((sum, line) => sum + line.quantity, 0);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          Shopping cart
        </h1>
        <Button asChild variant="ghost" size="touch">
          <Link to="/products">
            <ArrowLeft aria-hidden="true" />
            Continue shopping
          </Link>
        </Button>
      </div>
      {!cart.buyer ? (
        <p role="alert" className="rounded-xl border bg-card p-5">
          A buyer account is needed to use a shopping cart.
        </p>
      ) : cart.status === "loading" || cart.status === "idle" ? (
        <RoutePending />
      ) : cart.status === "error" ? (
        <section
          role="alert"
          className="space-y-3 rounded-xl border bg-card p-5"
        >
          <h2 className="font-heading text-xl font-bold">
            Your cart needs refreshing
          </h2>
          <p className="text-sm text-muted-foreground">{cart.error}</p>
          <p className="text-sm text-muted-foreground">
            Check the saved quantities before trying again.
          </p>
          <Button
            variant="outline"
            size="touch"
            onClick={() => void cart.refresh()}
          >
            Refresh cart
          </Button>
        </section>
      ) : (
        <>
          {cart.lines.length === 0 ? (
            <section className="grid justify-items-center gap-3 rounded-xl border bg-card px-4 py-12 text-center sm:py-16">
              <span className="grid size-14 place-items-center rounded-full bg-secondary text-secondary-foreground">
                <ShoppingBag aria-hidden="true" className="size-6" />
              </span>
              <h2 className="font-heading text-xl font-bold">
                Your cart is empty
              </h2>
              <p className="text-sm text-muted-foreground">
                Find something you like in Shop and add it to your cart.
              </p>
              <Button asChild variant="marketplace" size="touch">
                <Link to="/products">
                  Browse products
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </section>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
              <section
                aria-labelledby="live-cart-items"
                aria-busy={cart.busy}
                className="min-w-0 overflow-hidden rounded-xl border bg-card"
              >
                <h2 id="live-cart-items" className="sr-only">
                  Cart items
                </h2>
                <div
                  aria-hidden="true"
                  className="hidden grid-cols-[minmax(0,1fr)_10.5rem_6.25rem_3rem] items-center gap-4 border-b px-5 py-3 text-xs font-semibold text-muted-foreground md:grid"
                >
                  <span>Product</span>
                  <span>Quantity</span>
                  <span className="text-right">Item total</span>
                  <span>Remove</span>
                </div>
                <ul className="divide-y">
                  {cart.lines.map((line) => (
                    <li
                      key={line.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-3.5 py-3 sm:px-5 md:grid-cols-[minmax(0,1fr)_10.5rem_6.25rem_3rem] md:gap-x-4"
                    >
                      <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-3">
                        <ProductPhoto
                          image={line.image}
                          className="size-14 shrink-0 rounded-md md:size-16"
                        />
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold sm:text-base">
                            <Link
                              to={`/products/live/${line.productId}`}
                              className="hover:underline wrap-anywhere"
                            >
                              {line.name}
                            </Link>
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {formatProductPrice(line.unitPrice)}
                            {line.unit
                              ? ` per ${line.unit}`
                              : " · selling unit unavailable"}
                          </p>
                          {line.unit && (
                            <p className="text-xs text-muted-foreground">
                              {measuredQuantity(line.unit, line.quantity)
                                ? `${measuredQuantity(line.unit, line.quantity)} — `
                                : ""}
                              {line.quantity} × {line.unit}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="col-start-1 row-start-2 md:col-start-2 md:row-start-1">
                        {!line.unavailable && line.stock > 0 ? (
                          <QuantityStepper
                            key={`${line.id}:${line.quantity}`}
                            quantity={line.quantity}
                            maximum={line.stock}
                            commitOnBlur
                            disabled={cart.busy}
                            label={`Quantity for ${line.name}`}
                            onChange={(quantity) => {
                              if (quantity !== line.quantity)
                                void cart.update(line, quantity);
                            }}
                          />
                        ) : (
                          <span className="text-sm text-destructive">
                            Unavailable — remove this item
                          </span>
                        )}
                      </div>
                      <strong className="col-start-2 row-start-2 text-right text-sm tabular-nums sm:text-base md:col-start-3 md:row-start-1">
                        <span className="sr-only">Line subtotal </span>
                        {formatProductPrice(line.lineTotal)}
                      </strong>
                      <Button
                        variant="ghost"
                        size="touch-icon"
                        disabled={cart.busy}
                        aria-label={`Remove ${line.name}`}
                        className="col-start-2 row-start-1 justify-self-end md:col-start-4"
                        onClick={() => void cart.remove(line)}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                      {line.quantity > line.stock && (
                        <p
                          role="alert"
                          className="col-span-full text-sm text-destructive"
                        >
                          Only {line.stock} available. Reduce the quantity or
                          remove this item.
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
              <CartOrderSummary
                quantity={quantity}
                subtotal={cart.total}
                checkoutEnabled
              />
            </div>
          )}
        </>
      )}
      <RecentFinds placement="cart" />
    </div>
  );
}
