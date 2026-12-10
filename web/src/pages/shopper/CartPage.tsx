import { ArrowLeft, ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ProductPhoto } from "@/components/shared/ProductPhoto";
import { Button } from "@/components/ui/button";
import {
  cartItemKey,
  getCartLines,
  getCartQuantityLimit,
  removeCartItem,
  updateCartItem,
  useCart,
} from "@/features/shopper/cart";
import { formatProductPrice } from "@/features/shopper/products";
import { CartOrderSummary } from "./CartOrderSummary";
import { QuantityStepper } from "./QuantityStepper";
import { RecentFinds } from "./RecentFinds";
import { useSession } from "@/features/auth/session";
import { LiveCartPage } from "./LiveCartPage";

const cartColumns = "md:grid-cols-[minmax(0,1fr)_10.5rem_6.25rem_3rem]";

export default function CartPage() {
  const session = useSession();
  return session ? <LiveCartPage key={session.user.id} /> : <PreviewCartPage />;
}

function PreviewCartPage() {
  const items = useCart();
  const [announcement, setAnnouncement] = useState("");
  const lines = getCartLines(items);
  const totalQuantity = lines.reduce(
    (total, { item }) => total + item.quantity,
    0,
  );
  const subtotal =
    lines.reduce((sum, line) => sum + Math.round(line.total * 100), 0) / 100;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          Shopping cart
        </h1>
        {lines.length > 0 && (
          <Button asChild variant="ghost" size="touch">
            <Link to="/products">
              <ArrowLeft aria-hidden="true" /> Continue shopping
            </Link>
          </Button>
        )}
      </div>
      <p className="sr-only" role="status">
        {announcement}
      </p>
      <p className="rounded-lg bg-secondary p-3 text-sm">
        This is your demo cart.{" "}
        <Link
          className="font-semibold underline"
          to="/sign-in?returnTo=%2Fcart"
        >
          Sign in to view your saved shopping cart.
        </Link>{" "}
        Demo items are not transferred to a live account.
      </p>

      <div className="grid items-start gap-5">
        {lines.length === 0 ? (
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
            <Button asChild variant="marketplace" size="touch" className="mt-2">
              <Link to="/products">
                Browse products <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </section>
        ) : (
          <div className="contents lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)] lg:items-start lg:gap-5">
            <section
              aria-labelledby="cart-items"
              className="min-w-0 overflow-hidden rounded-xl border bg-card"
            >
              <h2 id="cart-items" className="sr-only">
                Cart items
              </h2>
              <div
                aria-hidden="true"
                className={
                  "hidden items-center gap-4 border-b px-5 py-3 text-xs font-semibold text-muted-foreground md:grid " +
                  cartColumns
                }
              >
                <span>Product</span>
                <span>Quantity</span>
                <span className="text-right">Item total</span>
                <span className="text-center">Remove</span>
              </div>
              <ul className="divide-y">
                {lines.map(({ item, product, size, price, total }) => {
                  const maximum = getCartQuantityLimit(items, product, size);
                  const unit = size?.label ?? product.unit;
                  const itemLabel = size
                    ? product.name + ", " + size.label
                    : product.name;
                  const sizeQuery = size
                    ? "?" + new URLSearchParams({ size: size.id }).toString()
                    : "";

                  return (
                    <li
                      key={cartItemKey(item)}
                      className={
                        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-3.5 py-3 sm:px-5 md:gap-x-4 " +
                        cartColumns
                      }
                    >
                      <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-3">
                        <ProductPhoto
                          image={product.image}
                          className="size-14 shrink-0 rounded-md md:size-16"
                        />
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold sm:text-base">
                            <Link
                              className="wrap-anywhere hover:underline"
                              to={
                                "/products/" +
                                encodeURIComponent(product.id) +
                                sizeQuery
                              }
                            >
                              {product.name}
                            </Link>
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {formatProductPrice(price)} per {unit}
                          </p>
                        </div>
                      </div>

                      <div className="col-start-1 row-start-2 md:col-start-2 md:row-start-1">
                        {maximum > 0 ? (
                          <QuantityStepper
                            quantity={item.quantity}
                            maximum={maximum}
                            label={"Quantity for " + itemLabel}
                            onChange={(quantity) =>
                              updateCartItem(item, quantity)
                            }
                          />
                        ) : (
                          <span className="text-sm font-medium text-destructive">
                            Unavailable
                          </span>
                        )}
                      </div>
                      <strong className="col-start-2 row-start-2 text-right text-sm tabular-nums sm:text-base md:col-start-3 md:row-start-1">
                        <span className="sr-only">Line subtotal </span>
                        {formatProductPrice(total)}
                      </strong>
                      <Button
                        type="button"
                        variant="ghost"
                        size="touch-icon"
                        className="col-start-2 row-start-1 justify-self-end md:col-start-4 md:justify-self-center"
                        aria-label={"Remove " + itemLabel}
                        onClick={() => {
                          removeCartItem(item);
                          setAnnouncement(itemLabel + " removed.");
                        }}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                      {maximum > 0 && item.quantity > maximum && (
                        <p className="col-span-full text-sm text-destructive">
                          Only {maximum} available. Reduce the quantity to keep
                          this item.
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
            <CartOrderSummary quantity={totalQuantity} subtotal={subtotal} />
          </div>
        )}
        <RecentFinds placement="cart" />
      </div>
    </div>
  );
}
