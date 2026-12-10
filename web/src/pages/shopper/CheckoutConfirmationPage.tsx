import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoutePending } from "@/components/shared/AppExperience";
import { ApiError, useSession } from "@/features/auth/session";
import {
  fetchCheckout,
  type CheckoutRecord,
} from "@/features/shopper/checkout";
import { formatProductPrice } from "@/features/shopper/products";
import { CheckoutItems } from "./CheckoutItems";
import {
  rememberPlacedCheckout,
  useOrderUpdates,
} from "@/features/shopper/order-updates";
import { refreshCurrentCart } from "@/features/shopper/live-cart";

export default function CheckoutConfirmationPage() {
  const session = useSession();
  const { checkoutId } = useParams();
  const id = Number(checkoutId);
  if (!session)
    return (
      <section className="space-y-3 rounded-xl border bg-card p-5">
        <h1 className="font-heading text-2xl font-bold">
          Sign in to view your order
        </h1>
        <Button asChild variant="marketplace" size="touch">
          <Link
            to={`/sign-in?returnTo=${encodeURIComponent(`/checkout/${checkoutId}`)}`}
          >
            Sign in
          </Link>
        </Button>
      </section>
    );
  if (session.user.role !== "CONSUMER" || !Number.isSafeInteger(id) || id < 1)
    return (
      <section className="space-y-3 rounded-xl border bg-card p-5">
        <h1 className="font-heading text-2xl font-bold">Order not found</h1>
        <Link className="font-semibold underline" to="/account/orders">
          My orders
        </Link>
      </section>
    );
  return <Confirmation key={`${session.user.id}:${id}`} id={id} />;
}
function Confirmation({ id }: { id: number }) {
  const updates = useOrderUpdates();
  const confirmed = updates.confirmed.find((record) => record.id === id);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{
    attempt: number;
    record?: CheckoutRecord;
    missing?: boolean;
    error?: string;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    fetchCheckout(id, controller.signal)
      .then((record) => {
        if (!controller.signal.aborted) {
          setLoaded({ attempt, record });
          rememberPlacedCheckout(record);
          void refreshCurrentCart();
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoaded({
            attempt,
            missing: error instanceof ApiError && error.status === 404,
            error:
              error instanceof Error
                ? error.message
                : "Your order could not be loaded.",
          });
      });
    return () => controller.abort();
  }, [id, attempt]);
  if (loaded?.attempt !== attempt && !confirmed) return <RoutePending />;
  if (!loaded?.record && !confirmed)
    return (
      <section role="alert" className="space-y-3 rounded-xl border bg-card p-5">
        <h1 className="font-heading text-2xl font-bold">
          {loaded?.missing
            ? "Order not found"
            : "Your order could not be loaded"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {loaded?.missing
            ? "This order is unavailable for your account."
            : loaded?.error}
        </p>
        <div className="flex flex-wrap gap-2">
          {!loaded?.missing && (
            <Button
              variant="outline"
              onClick={() => setAttempt((value) => value + 1)}
            >
              Try again
            </Button>
          )}
          <Button asChild variant="marketplace" size="touch">
            <Link to="/account/orders">My orders</Link>
          </Button>
        </div>
      </section>
    );
  const record = loaded?.record ?? confirmed!;
  return (
    <div className="space-y-5">
      <section className="space-y-3 rounded-xl border bg-card p-5 sm:p-6">
        <CheckCircle2 aria-hidden="true" className="size-10 text-primary" />
        <h1 className="font-heading text-3xl font-bold sm:text-4xl">
          Order placed
        </h1>
        <p className="font-semibold">Checkout #{record.id}</p>
        <p className="text-sm text-muted-foreground">
          {new Intl.DateTimeFormat("en-KE", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Africa/Nairobi",
          }).format(new Date(record.createdAt))}{" "}
          EAT
        </p>
        <p className="text-sm text-muted-foreground">
          Your order has been saved. Each shop will prepare its part separately.
        </p>
        {loaded?.attempt === attempt && loaded.error && (
          <div role="alert" className="space-y-2 text-sm">
            <p>
              Your order was saved, but its latest details could not load.{" "}
              {loaded.error}
            </p>
            <Button
              variant="outline"
              size="touch"
              onClick={() => setAttempt((value) => value + 1)}
            >
              Refresh order
            </Button>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="marketplace" size="touch">
            <Link to="/account/orders">View my orders</Link>
          </Button>
          <Button asChild variant="outline" size="touch">
            <Link to="/products">Continue shopping</Link>
          </Button>
        </div>
      </section>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <CheckoutItems
          groups={record.orders.map((order) => ({
            id: order.id,
            name: order.vendor.businessName,
            subtotal: order.subtotal,
            orderId: order.id,
            status: order.status,
            items: order.items.map((item) => ({
              id: item.id,
              name: item.productName,
              unit: item.unit,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              lineTotal: Math.round(item.unitPrice * 100 * item.quantity) / 100,
            })),
          }))}
        />
        <aside className="space-y-4 rounded-xl border bg-card p-5 lg:sticky lg:top-24">
          <h2 className="font-heading text-xl font-bold">
            Delivery and costing
          </h2>
          <p className="whitespace-pre-line text-sm wrap-anywhere">
            {record.deliveryAddress}
          </p>
          <p className="text-sm">{record.deliveryPhone}</p>
          <dl className="border-t pt-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt>Ordered items total</dt>
              <dd className="font-semibold tabular-nums">
                {formatProductPrice(record.total)}
              </dd>
            </div>
          </dl>
          <p className="text-xs leading-relaxed text-muted-foreground">
            This total covers the ordered items. Delivery charges and payment
            are not handled by this checkout.
          </p>
        </aside>
      </div>
    </div>
  );
}
