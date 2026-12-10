import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router";
import { ArrowLeft, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoutePending } from "@/components/shared/AppExperience";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@/components/ui/pagination";
import { OrderProductImages } from "@/components/shared/OrderProductImages";
import {
  sampleProducts,
  type ProductSummary,
} from "@/features/shopper/products";
import { fetchCheckouts } from "@/features/shopper/checkout";
import { useOrderUpdates } from "@/features/shopper/order-updates";

const money = (value: number | string) =>
  "KSh " + Number(value).toLocaleString("en-KE");
const statusNames: Record<string, string> = {
  PENDING: "Preparing",
  READY: "Ready for pickup",
  PICKED_UP: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
type OrderStatus = string;
type OrderItem = {
  id: number;
  productId?: number;
  image?: ProductSummary["image"];
  imageUrl?: string | null;
  productName: string;
  unitPrice: string | number;
  quantity: number;
  unit?: string;
};
type VendorOrder = {
  id: number;
  status: OrderStatus;
  deliveredAt?: string | null;
  subtotal: string | number;
  vendor: { businessName: string };
  items: OrderItem[];
};
type Checkout = {
  id: number;
  createdAt: string;
  deliveryAddress: string;
  deliveryPhone: string;
  orders: VendorOrder[];
};
type OrderView = VendorOrder & {
  checkoutId: number;
  date: string;
  address: string;
  phone: string;
};
const filters = [
  { value: "active", label: "Ongoing / Delivered" },
  { value: "cancelled", label: "Cancelled" },
] as const;
// Samples are only used in the development account preview.
const exampleOrders: OrderView[] = sampleProducts
  .slice(0, 10)
  .map((product, index) => ({
    id: 1001 + index,
    checkoutId: 1001 + index,
    date: "2026-12-" + String(4 - (index % 4)).padStart(2, "0"),
    status: (["PENDING", "DELIVERED", "CANCELLED"] as const)[index % 3],
    deliveredAt: index % 3 === 1 ? "2026-12-04T09:00:00Z" : null,
    subtotal: product.price * ((index % 2) + 1),
    vendor: { businessName: product.vendor },
    items: [
      {
        id: index,
        productName: product.name,
        image: product.image,
        unitPrice: product.price,
        quantity: (index % 2) + 1,
      },
    ],
    address: "Sample delivery address, Nakuru",
    phone: "Sample phone",
  }));

export function AccountOrders({ preview }: { preview: boolean }) {
  const [params, setParams] = useSearchParams();
  const updates = useOrderUpdates();
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([updates.userId, updates.version, attempt]);
  const [loaded, setLoaded] = useState<{
    userId: number;
    key: string;
    orders: OrderView[];
    error?: string;
  }>();
  const flatten = (checkouts: readonly Checkout[]): OrderView[] =>
    checkouts.flatMap((checkout) =>
      checkout.orders.map((order) => ({
        ...order,
        checkoutId: checkout.id,
        date: checkout.createdAt,
        address: checkout.deliveryAddress,
        phone: checkout.deliveryPhone,
      })),
    );
  useEffect(() => {
    if (preview || !updates.userId) return;
    const userId = updates.userId;
    const controller = new AbortController();
    fetchCheckouts(controller.signal)
      .then((checkouts) => {
        if (!controller.signal.aborted)
          setLoaded({ userId, key, orders: flatten(checkouts) });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoaded((current) => ({
            userId,
            key,
            orders: current?.userId === userId ? current.orders : [],
            error:
              error instanceof Error
                ? error.message
                : "Your orders could not be loaded.",
          }));
      });
    return () => controller.abort();
  }, [preview, key, updates.userId]);
  useEffect(() => {
    if (preview) return;
    const refresh = () => setAttempt((value) => value + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [preview]);
  const ownLoaded = loaded?.userId === updates.userId ? loaded : undefined;
  const error = ownLoaded?.error;
  const refreshing = !preview && ownLoaded?.key !== key;
  const byId = new Map<number, OrderView>();
  for (const order of flatten(updates.confirmed)) byId.set(order.id, order);
  for (const order of ownLoaded?.orders ?? []) byId.set(order.id, order);
  const filter =
    params.get("status")?.toLowerCase() === "cancelled"
      ? "cancelled"
      : "active";
  const orders = preview
    ? exampleOrders
    : [...byId.values()].sort(
        (a, b) => b.checkoutId - a.checkoutId || a.id - b.id,
      );
  function matches(order: OrderView, value: typeof filter) {
    return value === "cancelled"
      ? order.status === "CANCELLED"
      : order.status !== "CANCELLED";
  }
  const filtered = orders.filter((order) => matches(order, filter));
  const pageCount = Math.max(1, Math.ceil(filtered.length / 5));
  const requestedPage = Number(params.get("page"));
  const page = Number.isFinite(requestedPage)
    ? Math.min(pageCount, Math.max(1, Math.floor(requestedPage)))
    : 1;
  const selected = orders.find(
    (order) => String(order.id) === params.get("order"),
  );
  function update(values: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setParams(next);
  }
  const refreshControl = !preview && (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p
        role={error ? "alert" : "status"}
        className={
          error ? "text-sm text-destructive" : "text-sm text-muted-foreground"
        }
      >
        {error
          ? `Your saved orders are shown, but the latest updates could not load. ${error}`
          : refreshing
            ? "Refreshing orders…"
            : "Your orders are up to date."}
      </p>
      <Button
        variant="outline"
        size="touch"
        disabled={refreshing}
        onClick={() => setAttempt((value) => value + 1)}
      >
        {error ? "Try again" : "Refresh orders"}
      </Button>
    </div>
  );
  if (!preview && !ownLoaded && !orders.length) return <RoutePending />;
  if (error && !orders.length)
    return (
      <div role="alert" className="space-y-3">
        <p>{error}</p>
        <Button
          variant="outline"
          onClick={() => setAttempt((value) => value + 1)}
          disabled={refreshing}
        >
          Try again
        </Button>
      </div>
    );
  if (selected)
    return (
      <div className="space-y-5">
        {refreshControl}
        <Button variant="ghost" onClick={() => update({ order: null })}>
          <ArrowLeft aria-hidden="true" /> Back to orders
        </Button>
        <div>
          <p className="text-sm text-muted-foreground">
            {preview ? "Sample order" : "Order placed"} -{" "}
            {new Date(selected.date).toLocaleDateString("en-KE")}
          </p>
          <h3 className="mt-1 font-heading text-xl font-bold">
            Order #{selected.id}
          </h3>
          <p className="mt-2 font-semibold text-primary">
            {statusNames[selected.status] ?? selected.status}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Checkout #{selected.checkoutId} / {selected.vendor.businessName}
          </p>
        </div>
        <ul aria-label="Ordered items" className="divide-y rounded-xl border px-5">
          {selected.items.map((item) => (
            <li key={item.id} className="flex items-start gap-3 py-4 sm:gap-4">
              <OrderProductImages items={[item]} />
              <div className="min-w-0 flex-1">
                <h4 className="font-semibold wrap-anywhere">{item.productName}</h4>
                <p className="mt-2 text-sm text-muted-foreground">
                  {item.quantity} × {item.unit ? `${item.unit} · ` : ""}
                  {money(item.unitPrice)} each
                </p>
                <p className="mt-2 font-semibold">
                  {money(Number(item.unitPrice) * item.quantity)}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-lg font-bold">
          Order subtotal: {money(selected.subtotal)}
        </p>
        <section className="rounded-xl bg-secondary/40 p-5">
          <h4 className="font-semibold">Delivery details</h4>
          <p className="mt-2 whitespace-pre-line text-sm">{selected.address}</p>
          <p className="mt-2 text-sm">{selected.phone}</p>
        </section>
        <p className="text-sm text-muted-foreground">
          Each store in a checkout prepares and fulfils its own order. The
          status above applies to this store's items.
        </p>
      </div>
    );
  return (
    <div className="space-y-5">
      {refreshControl}
      {preview && (
        <p className="text-sm text-muted-foreground">
          Sample orders for reviewing the design.
        </p>
      )}
      <div
        role="group"
        aria-label="Filter orders"
        className="-mx-4 grid grid-cols-2 border-b sm:mx-0"
      >
        {filters.map(({ value, label }) => (
          <Button
            key={value}
            variant="ghost"
            size="touch"
            aria-pressed={value === filter}
            className={
              "h-auto min-h-12 min-w-0 rounded-none border-x-0 border-t-0 border-b-2 px-2 py-3 text-[11px] uppercase tracking-wide sm:text-sm " +
              (value === filter
                ? "border-primary font-bold text-primary"
                : "border-transparent text-muted-foreground")
            }
            onClick={() => update({ status: value, page: null, order: null })}
          >
            {label}
            <span className="hidden sm:inline">
              ({orders.filter((order) => matches(order, value)).length})
            </span>
          </Button>
        ))}
      </div>
      <p
        role="status"
        className="sr-only sm:not-sr-only sm:text-sm sm:text-muted-foreground"
      >
        {filtered.length} {filtered.length === 1 ? "order" : "orders"}
        {pageCount > 1 ? ` - Page ${page} of ${pageCount}` : ""}
      </p>
      {filtered.length ? (
        <ul
          aria-label="Your orders"
          className="-mx-4 space-y-2 bg-muted/60 py-2 sm:mx-0 sm:space-y-4 sm:bg-transparent sm:py-0"
        >
          {filtered.slice((page - 1) * 5, page * 5).map((order) => {
            const detailParams = new URLSearchParams(params);
            detailParams.set("order", String(order.id));
            return (
              <li key={order.id}>
                <Link
                  to={"?" + detailParams.toString()}
                  aria-label={"View order " + order.id}
                  className="group grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-3 bg-card px-4 py-3 transition-colors hover:bg-secondary/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:rounded-xl sm:border sm:p-4"
                >
                  <OrderProductImages items={order.items} />
                  <div className="min-w-0 space-y-1">
                    <h3 className="truncate text-sm font-semibold group-hover:underline">
                      {order.items[0]?.productName ?? "Order"}
                      {order.items.length > 1
                        ? ` + ${order.items.length - 1} more`
                        : ""}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Order #{order.id}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      Qty:{" "}
                      {order.items.reduce(
                        (sum, item) => sum + item.quantity,
                        0,
                      )}{" "}
                      · {money(order.subtotal)}
                    </p>
                    <span
                      className={
                        "inline-flex rounded-sm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide " +
                        (order.status === "DELIVERED"
                          ? "bg-primary text-primary-foreground"
                          : order.status === "CANCELLED"
                            ? "bg-muted text-muted-foreground"
                            : "bg-secondary text-primary")
                      }
                    >
                      {statusNames[order.status] ?? order.status}
                    </span>
                    <p className="text-xs font-medium">
                      {order.status === "DELIVERED" && order.deliveredAt
                        ? "Delivered on " +
                          new Date(order.deliveredAt).toLocaleDateString(
                            "en-KE",
                          )
                        : "Placed on " +
                          new Date(order.date).toLocaleDateString("en-KE")}
                    </p>
                  </div>
                  <span className="hidden text-sm font-semibold text-primary sm:block">
                    View details
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="py-12 text-center">
          <Package
            aria-hidden="true"
            className="mx-auto mb-4 size-12 text-primary"
          />
          <h3 className="font-heading text-xl font-bold">
            {orders.length
              ? "No orders with this status"
              : "You haven't placed an order yet"}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {orders.length
              ? "Try another filter to find your purchases."
              : "Your orders will appear here after your first purchase."}
          </p>
          <Button asChild size="touch" className="mt-6">
            <Link to="/products">Start shopping</Link>
          </Button>
        </div>
      )}
      {pageCount > 1 && (
        <Pagination aria-label="Order pages">
          <PaginationContent>
            <PaginationItem>
              <Button
                variant="outline"
                disabled={page === 1}
                onClick={() => update({ page: String(page - 1) })}
              >
                Previous
              </Button>
            </PaginationItem>
            {Array.from({ length: pageCount }, (_, index) => (
              <PaginationItem key={index}>
                <Button
                  variant={page === index + 1 ? "default" : "ghost"}
                  aria-current={page === index + 1 ? "page" : undefined}
                  aria-label={"Page " + (index + 1)}
                  onClick={() => update({ page: String(index + 1) })}
                >
                  {index + 1}
                </Button>
              </PaginationItem>
            ))}
            <PaginationItem>
              <Button
                variant="outline"
                disabled={page === pageCount}
                onClick={() => update({ page: String(page + 1) })}
              >
                Next
              </Button>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}
