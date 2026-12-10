import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { RoutePending } from "@/components/shared/AppExperience";
import {
  getSessionUserId,
  useSession,
  type AuthUser,
} from "@/features/auth/session";
import {
  readDeliveryAddresses,
  saveDeliveryAddresses,
} from "@/features/shopper/addresses";
import { cartSignature, useLiveCart } from "@/features/shopper/live-cart";
import { deliveryText, useCheckoutAttempt } from "@/features/shopper/checkout";
import { formatProductPrice } from "@/features/shopper/products";
import {
  CheckoutDeliveryForm,
  type DeliveryInput,
} from "./CheckoutDeliveryForm";
import { CheckoutItems, type CheckoutGroup } from "./CheckoutItems";
import { CheckoutRecovery } from "./CheckoutRecovery";

export default function CheckoutPage() {
  const session = useSession();
  if (!session)
    return (
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <h1 className="font-heading text-3xl font-bold">Sign in to checkout</h1>
        <p className="text-muted-foreground">
          Use a buyer account and your saved shopping cart to place an order.
          Demo cart items are not transferred.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="marketplace" size="touch">
            <Link to="/sign-in?returnTo=%2Fcheckout">Sign in</Link>
          </Button>
          <Button asChild variant="outline" size="touch">
            <Link to="/sign-up?returnTo=%2Fcheckout">Create account</Link>
          </Button>
        </div>
      </section>
    );
  if (session.user.role !== "CONSUMER")
    return (
      <section className="space-y-3 rounded-xl border bg-card p-5">
        <h1 className="font-heading text-2xl font-bold">
          Buyer account required
        </h1>
        <p>Sign in with a buyer account to place a shopping order.</p>
        <Link
          className="inline-flex min-h-11 items-center font-semibold underline"
          to="/products"
        >
          Back to Shop
        </Link>
      </section>
    );
  return <LiveCheckout key={session.user.id} user={session.user} />;
}
function LiveCheckout({ user }: { user: AuthUser }) {
  const cart = useLiveCart();
  const attempt = useCheckoutAttempt(user.id);
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState(() => readDeliveryAddresses());
  const [input, setInput] = useState<DeliveryInput>(() => {
    const first = addresses.find((a) => a.isDefault) ?? addresses[0];
    return {
      selectedId: first?.id ?? "",
      label: first?.label ?? "",
      recipient: first?.recipient ?? user.name,
      phone: first?.phone ?? "",
      address: first?.address ?? "",
      instructions: first?.instructions ?? "",
      save: false,
      makeDefault: false,
    };
  });
  const [review, setReview] = useState<{
    cart: string;
    delivery: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const posting = useRef(false);
  const alive = useRef(true);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const delivery = {
    deliveryAddress: deliveryText(input),
    deliveryPhone: input.phone.trim(),
  };
  const signature = cartSignature(cart);
  const reviewing =
    !!review &&
    review.cart === signature &&
    review.delivery === JSON.stringify(delivery);
  useEffect(() => {
    if (reviewing) heading.current?.focus({ preventScroll: true });
  }, [reviewing]);
  const groups = new Map<number, CheckoutGroup>();
  for (const line of cart.lines) {
    const group = groups.get(line.vendorId) ?? {
      id: line.vendorId,
      name: line.vendorName,
      subtotal: 0,
      items: [],
    };
    group.subtotal = Math.round((group.subtotal + line.lineTotal) * 100) / 100;
    group.items.push({
      id: line.id,
      name: line.name,
      quantity: line.quantity,
      unit: line.unit,
      unitPrice: line.unitPrice,
      lineTotal: line.lineTotal,
      image: line.image,
    });
    groups.set(line.vendorId, group);
  }
  function reviewOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (cart.busy || cart.status !== "ready") return;
    if (
      !input.recipient.trim() ||
      !input.address.trim() ||
      !/^\+?[0-9 ()-]{7,19}$/.test(input.phone.trim())
    ) {
      setError(
        "Enter a recipient, delivery address and reachable phone number.",
      );
      return;
    }
    if (delivery.deliveryAddress.length > 200) {
      setError(
        "Keep the recipient, address and directions within 200 characters in total.",
      );
      return;
    }
    if (
      cart.lines.some((line) => line.unavailable || line.quantity > line.stock)
    ) {
      setError("Update unavailable quantities in your cart before continuing.");
      return;
    }
    if (!input.selectedId && input.save) {
      if (!input.label.trim()) {
        setError("Add a label for the saved address.");
        return;
      }
      const entry = {
        id: crypto.randomUUID(),
        label: input.label.trim(),
        recipient: input.recipient.trim(),
        address: input.address.trim(),
        phone: input.phone.trim(),
        instructions: input.instructions.trim(),
        isDefault: input.makeDefault || !addresses.length,
      };
      const next = [
        ...addresses.map((a) =>
          entry.isDefault ? { ...a, isDefault: false } : a,
        ),
        entry,
      ];
      if (!saveDeliveryAddresses(next)) {
        setError(
          "This browser could not save your address. Uncheck Save to my addresses to continue with this order.",
        );
        return;
      }
      setAddresses(next);
      setInput({ ...input, selectedId: entry.id, save: false });
    }
    setError("");
    setReview({ cart: signature, delivery: JSON.stringify(delivery) });
  }
  async function placeOrder() {
    if (posting.current || !reviewing) return;
    posting.current = true;
    setSubmitting(true);
    setError("");
    try {
      const record = await cart.checkout(signature, delivery);
      if (alive.current && getSessionUserId() === user.id)
        navigate(`/checkout/${record.id}`, { replace: true });
    } catch (e) {
      if (alive.current) {
        setError(
          e instanceof Error ? e.message : "The order could not be confirmed.",
        );
        setReview(null);
      }
    } finally {
      posting.current = false;
      if (alive.current) setSubmitting(false);
    }
  }
  if (!submitting && attempt && attempt.status !== "confirmed")
    return (
      <CheckoutRecovery
        key={attempt.attemptId}
        userId={user.id}
        busy={cart.busy}
        onResume={async () => {
          setReview(null);
          setError("");
          await cart.refresh();
        }}
      />
    );
  if (!submitting && (cart.status === "idle" || cart.status === "loading"))
    return <RoutePending />;
  if (!submitting && cart.status === "error")
    return (
      <section className="space-y-3 rounded-xl border bg-card p-5">
        <h1 className="font-heading text-2xl font-bold">
          Refresh your cart before checkout
        </h1>
        <p role="alert" className="text-sm text-destructive">
          {error || cart.error}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="touch"
            onClick={() => void cart.refresh()}
          >
            Refresh cart
          </Button>
          <Button asChild variant="ghost" size="touch">
            <Link to="/cart">Edit cart</Link>
          </Button>
        </div>
      </section>
    );
  if (!submitting && !cart.lines.length)
    return (
      <section className="space-y-3 rounded-xl border bg-card p-5 text-center">
        <h1 className="font-heading text-3xl font-bold">Your cart is empty</h1>
        <p className="text-muted-foreground">
          Add a product before continuing to checkout.
        </p>
        {attempt?.checkoutId && (
          <Link
            className="inline-flex min-h-11 items-center font-semibold underline"
            to={`/checkout/${attempt.checkoutId}`}
          >
            View checkout #{attempt.checkoutId}
          </Link>
        )}
        <Button asChild variant="marketplace" size="touch">
          <Link to="/products">
            Browse products <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </section>
    );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-heading text-3xl font-bold sm:text-4xl">
          Checkout
        </h1>
        <Button asChild variant="ghost" size="touch">
          <Link to="/cart">
            <ArrowLeft aria-hidden="true" />
            Edit cart
          </Link>
        </Button>
      </div>
      <ol
        aria-label="Checkout progress"
        className="flex flex-wrap gap-6 text-sm"
      >
        <li
          aria-current={!reviewing ? "step" : undefined}
          className={!reviewing ? "font-semibold" : "text-muted-foreground"}
        >
          Delivery details
        </li>
        <li
          aria-current={reviewing ? "step" : undefined}
          className={reviewing ? "font-semibold" : "text-muted-foreground"}
        >
          Review order
        </li>
      </ol>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <div className="min-w-0 space-y-4">
          {review && !reviewing && (
            <p role="status" className="rounded-lg bg-secondary p-3 text-sm">
              Your cart or delivery details changed. Review the current details
              again.
            </p>
          )}
          {!reviewing ? (
            <CheckoutDeliveryForm
              input={input}
              addresses={addresses}
              onChange={setInput}
              onSubmit={reviewOrder}
              disabled={submitting || cart.busy}
            />
          ) : (
            <section className="space-y-3 rounded-xl border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  ref={heading}
                  tabIndex={-1}
                  className="font-heading text-xl font-bold"
                >
                  Review delivery details
                </h2>
                <Button
                  variant="ghost"
                  size="touch"
                  disabled={submitting}
                  onClick={() => setReview(null)}
                >
                  Edit details
                </Button>
              </div>
              <p className="whitespace-pre-line text-sm wrap-anywhere">
                {delivery.deliveryAddress}
              </p>
              <p className="text-sm">{delivery.deliveryPhone}</p>
            </section>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <CheckoutItems groups={[...groups.values()]} />
        </div>
        <aside
          aria-labelledby="checkout-summary"
          className="space-y-4 rounded-xl border bg-card p-4 sm:p-5 lg:sticky lg:top-24"
        >
          <h2 id="checkout-summary" className="font-heading text-xl font-bold">
            Order summary
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt>Items</dt>
              <dd>
                {cart.lines.reduce((sum, line) => sum + line.quantity, 0)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Items subtotal</dt>
              <dd className="font-semibold tabular-nums">
                {formatProductPrice(cart.total)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Delivery charges</dt>
              <dd>Not included</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Online payment</dt>
              <dd>Not collected</dd>
            </div>
          </dl>
          <p className="border-t pt-3 text-xs leading-relaxed text-muted-foreground">
            This checkout places an order for the items shown. It does not
            collect payment or arrange delivery charges. Confirm those
            arrangements with the shop.
          </p>
          {reviewing ? (
            <Button
              variant="marketplace"
              size="touch"
              disabled={submitting || cart.busy}
              aria-busy={submitting}
              className="w-full"
              onClick={() => void placeOrder()}
            >
              {submitting ? "Placing order…" : "Place order"}
              <Check aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="submit"
              form="checkout-details"
              variant="marketplace"
              size="touch"
              disabled={submitting || cart.busy}
              className="w-full"
            >
              Review order
              <ArrowRight aria-hidden="true" />
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
