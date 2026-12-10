import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import {
  acknowledgeAttempt,
  readAttempt,
  fetchCheckouts,
  type CheckoutRecord,
} from "@/features/shopper/checkout";
import { rememberPlacedCheckout } from "@/features/shopper/order-updates";
import { refreshCurrentCart } from "@/features/shopper/live-cart";
import { formatProductPrice } from "@/features/shopper/products";

export function CheckoutRecovery({
  userId,
  busy,
  onResume,
}: {
  userId: number;
  busy: boolean;
  onResume: () => Promise<void>;
}) {
  const navigate = useNavigate();
  const [attemptId] = useState(() => readAttempt(userId)?.attemptId);
  const [orders, setOrders] = useState<CheckoutRecord[]>();
  const [pending, setPending] = useState(true);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const active = useRef(true);
  const checkOrders = useCallback(
    (signal?: AbortSignal) =>
      fetchCheckouts(signal)
        .then((list) => {
          if (active.current && !signal?.aborted) setOrders(list);
        })
        .catch((e: unknown) => {
          if (active.current && !signal?.aborted)
            setError(
              e instanceof Error ? e.message : "Your orders could not load.",
            );
        })
        .finally(() => {
          if (active.current && !signal?.aborted) setPending(false);
        }),
    [],
  );
  useEffect(() => {
    active.current = true;
    const controller = new AbortController();
    void checkOrders(controller.signal);
    return () => {
      active.current = false;
      controller.abort();
    };
  }, [checkOrders]);
  // All results remain within this account-keyed component; no shared receipt cache.
  return (
    <section
      aria-labelledby="checkout-recovery-title"
      className="space-y-4 rounded-xl border bg-card p-5"
    >
      <h1
        id="checkout-recovery-title"
        className="font-heading text-2xl font-bold"
      >
        Check your order status
      </h1>
      <p className="text-sm text-muted-foreground">
        We could not confirm an earlier checkout. We are checking your saved
        orders so you can confirm that purchase or continue with your current
        cart.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="marketplace"
          size="touch"
          disabled={pending}
          onClick={() => {
            setPending(true);
            setError("");
            setChecked(false);
            void checkOrders();
          }}
        >
          Check latest orders
        </Button>
        <Button asChild variant="outline" size="touch">
          <Link to="/account/orders">My orders</Link>
        </Button>
      </div>
      {pending && (
        <p role="status" className="text-sm text-muted-foreground">
          Checking your orders...
        </p>
      )}
      {orders && (
        <>
          <h2 className="font-semibold">Latest orders in this account</h2>
          {orders.length ? (
            <ul className="space-y-2">
              {orders.slice(0, 5).map((order) => (
                <li key={order.id} className="space-y-2 rounded-lg border p-3">
                  <Link
                    className="inline-flex min-h-11 items-center gap-2 font-semibold underline"
                    to={`/checkout/${order.id}`}
                  >
                    Checkout #{order.id} · {formatProductPrice(order.total)}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {new Intl.DateTimeFormat("en-KE", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Africa/Nairobi",
                    }).format(new Date(order.createdAt))}{" "}
                    EAT
                  </p>
                  <p className="text-sm">
                    {order.orders
                      .flatMap((shop) =>
                        shop.items.map(
                          (item) => `${item.quantity} x ${item.productName}`,
                        ),
                      )
                      .join(", ")}
                  </p>
                  <Button
                    variant="outline"
                    size="touch"
                    disabled={pending || busy}
                    onClick={async () => {
                      setPending(true);
                      setError("");
                      try {
                        await acknowledgeAttempt(userId, attemptId, order.id);
                        rememberPlacedCheckout(order);
                        void refreshCurrentCart();
                        navigate(`/checkout/${order.id}`);
                      } catch (e) {
                        if (active.current)
                          setError(
                            e instanceof Error
                              ? e.message
                              : "Wait before trying again.",
                          );
                      } finally {
                        if (active.current) setPending(false);
                      }
                    }}
                  >
                    This is the order I placed
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">
              No saved orders were found. If the earlier request is still
              running, an order could appear later. Check again if you are
              unsure.
            </p>
          )}
          <label className="flex min-h-11 items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-1 size-4 accent-primary"
            />
            I have checked my orders and want to continue with this cart. I
            understand the earlier order could still appear if its result was
            delayed.
          </label>
          <Button
            variant="outline"
            size="touch"
            disabled={!checked || pending || busy}
            onClick={async () => {
              setPending(true);
              try {
                await acknowledgeAttempt(userId, attemptId);
                await onResume();
              } catch (e) {
                if (active.current)
                  setError(
                    e instanceof Error
                      ? e.message
                      : "Wait before trying again.",
                  );
              } finally {
                if (active.current) setPending(false);
              }
            }}
          >
            Continue to checkout
          </Button>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
