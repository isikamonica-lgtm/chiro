import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { ArrowLeft, Bike, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PortalShell } from "@/components/portals/PortalShell";
import { apiRequest, useSession } from "@/features/auth/session";
import { adminNavigation } from "./admin-navigation";

const statuses = {
  PENDING: "Preparing",
  READY: "Ready for pickup",
  PICKED_UP: "Picked up",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
type Status = keyof typeof statuses;
type Rider = { id: number; name: string; email: string };
type Order = {
  id: number;
  checkoutId: number;
  status: Status;
  subtotal: string | number;
  createdAt: string;
  vendor: { businessName: string; phone: string; location: { name: string } };
  checkout: {
    id: number;
    user: { name: string };
    deliveryAddress: string;
    deliveryPhone: string;
  };
  rider: { id: number; name: string } | null;
  items: {
    id: number;
    productName: string;
    unit: string;
    unitPrice: string | number;
    quantity: number;
  }[];
};
const field =
  "min-h-11 w-full rounded-lg border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring";
const money = (value: string | number) =>
  `KSh ${Number(value).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const message = (error: unknown) =>
  error instanceof Error ? error.message : "The request failed. Try again.";
function readOrder(value: unknown): Order {
  const row = value as Order;
  if (
    !row ||
    !Number.isSafeInteger(row.id) ||
    !Object.hasOwn(statuses, row.status) ||
    !Number.isFinite(Number(row.subtotal)) ||
    !Array.isArray(row.items) ||
    row.items.some(
      (item) =>
        !Number.isSafeInteger(item?.id) ||
        typeof item.productName !== "string" ||
        typeof item.unit !== "string" ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        !Number.isFinite(Number(item.unitPrice)),
    ) ||
    typeof row.vendor?.businessName !== "string" ||
    typeof row.checkout?.user?.name !== "string" ||
    typeof row.checkout.deliveryAddress !== "string" ||
    typeof row.checkout.deliveryPhone !== "string" ||
    (row.rider !== null &&
      (!Number.isSafeInteger(row.rider?.id) ||
        typeof row.rider.name !== "string"))
  )
    throw new Error("Order details could not be read. Try again.");
  return row;
}
function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-KE", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}
function StatusBadge({ status }: { status: Status }) {
  return (
    <span className="inline-block rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-forest">
      {statuses[status]}
    </span>
  );
}

export default function AdminOrdersPage() {
  const session = useSession();
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get("status") ?? "";
  const status = Object.hasOwn(statuses, rawStatus) ? rawStatus : "";
  const unassigned = params.get("unassigned") === "true";
  const rawId = Number(params.get("order"));
  const selectedId = Number.isSafeInteger(rawId) && rawId > 0 ? rawId : null;
  const requestedPage = Number(params.get("page"));
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;
  const [reload, setReload] = useState(0);
  const [loaded, setLoaded] = useState<{
    key: string;
    orders?: Order[];
    error?: string;
  }>();
  const key = `${session?.user.id}:${status}:${unassigned}:${reload}`;
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams();
    if (status) query.set("status", status);
    if (unassigned) query.set("unassigned", "true");
    apiRequest<unknown>(`admin/orders?${query}`, undefined, controller.signal)
      .then((value) => {
        if (!Array.isArray(value))
          throw new Error("The order list could not be read.");
        const orders = value.map(readOrder);
        if (!controller.signal.aborted) setLoaded({ key, orders });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoaded({ key, error: message(error) });
      });
    return () => controller.abort();
  }, [key, status, unassigned]);
  const ready = loaded?.key === key;
  const orders = ready ? loaded.orders : undefined;
  const pages = Math.max(1, Math.ceil((orders?.length ?? 0) / 10));
  const currentPage = Math.min(page, pages);
  function change(values: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(values)) {
      if (value === null || value === "") next.delete(name);
      else next.set(name, value);
    }
    setParams(next);
  }
  return (
    <PortalShell
      section="Admin"
      title="Orders"
      subtitle="Review store orders and assign a rider for pickup and delivery."
      nav={adminNavigation}
    >
      <section className="rounded-xl border bg-card p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-bold">
              Marketplace orders
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Each store in a checkout has its own order and delivery
              assignment.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => setReload((value) => value + 1)}
          >
            <RefreshCw aria-hidden="true" /> Refresh orders
          </Button>
        </div>
        <div className="mt-5 flex flex-wrap items-end gap-4">
          <label className="w-full space-y-1 text-sm font-semibold sm:w-60">
            Order status
            <select
              className={field}
              value={status}
              onChange={(e) =>
                change({ status: e.target.value, page: null, order: null })
              }
            >
              <option value="">All statuses</option>
              {Object.entries(statuses).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={unassigned}
              onChange={(e) =>
                change({
                  unassigned: e.target.checked ? "true" : null,
                  page: null,
                  order: null,
                })
              }
            />{" "}
            Unassigned orders only
          </label>
        </div>
      </section>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
        <section
          aria-label="Order list"
          className={`${selectedId ? "hidden lg:block " : ""}min-w-0 rounded-xl border bg-card p-4 sm:p-5`}
        >
          {!ready ? (
            <p role="status">Loading orders...</p>
          ) : loaded.error ? (
            <div className="space-y-3">
              <p role="alert" className="text-sm text-destructive">
                {loaded.error}
              </p>
              <Button
                variant="outline"
                onClick={() => setReload((value) => value + 1)}
              >
                Try again
              </Button>
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-muted-foreground">
                {orders?.length ?? 0} matching orders
              </p>
              {!orders?.length ? (
                <p className="py-10 text-center text-sm">
                  No orders match these filters.
                </p>
              ) : (
                <div className="space-y-3">
                  {orders
                    .slice((currentPage - 1) * 10, currentPage * 10)
                    .map((order) => (
                      <button
                        key={order.id}
                        type="button"
                        aria-label={`View order #${order.id}`}
                        aria-pressed={selectedId === order.id}
                        onClick={() => change({ order: String(order.id) })}
                        className={`w-full space-y-2 rounded-xl border p-4 text-left transition-colors hover:bg-secondary/40 focus-visible:outline-2 focus-visible:outline-ring ${selectedId === order.id ? "border-forest bg-secondary/40" : ""}`}
                      >
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold">
                            Order #{order.id}
                          </span>
                          <StatusBadge status={order.status} />
                        </span>
                        <span className="block text-sm font-semibold">
                          {order.vendor.businessName}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          Checkout #{order.checkoutId} ·{" "}
                          {order.checkout.user.name}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {dateLabel(order.createdAt)}
                        </span>
                        <span className="flex flex-wrap justify-between gap-2 text-sm">
                          <span>
                            {order.rider?.name ?? "No rider assigned"}
                          </span>
                          <span className="font-semibold">
                            {money(order.subtotal)}
                          </span>
                        </span>
                      </button>
                    ))}
                </div>
              )}
              {pages > 1 && (
                <div className="mt-5 flex items-center justify-between gap-2">
                  <Button
                    variant="outline"
                    disabled={currentPage === 1}
                    onClick={() =>
                      change({ page: String(currentPage - 1), order: null })
                    }
                  >
                    Previous
                  </Button>
                  <span className="text-xs">
                    {currentPage} / {pages}
                  </span>
                  <Button
                    variant="outline"
                    disabled={currentPage === pages}
                    onClick={() =>
                      change({ page: String(currentPage + 1), order: null })
                    }
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
        <section
          aria-label="Order details"
          className={`${selectedId ? "" : "hidden lg:block "}min-w-0 rounded-xl border bg-card p-4 sm:p-6`}
        >
          {selectedId ? (
            <>
              <Button
                variant="ghost"
                className="mb-4 lg:hidden"
                onClick={() => change({ order: null })}
              >
                <ArrowLeft aria-hidden="true" /> Back to orders
              </Button>
              <OrderDetails
                key={`${session?.user.id}:${selectedId}`}
                id={selectedId}
                onAssigned={() => setReload((value) => value + 1)}
              />
            </>
          ) : (
            <p className="py-16 text-center text-sm text-muted-foreground">
              Choose an order to review its items and delivery assignment.
            </p>
          )}
        </section>
      </div>
    </PortalShell>
  );
}

function OrderDetails({
  id,
  onAssigned,
}: {
  id: number;
  onAssigned: () => void;
}) {
  const [reload, setReload] = useState(0);
  const [loaded, setLoaded] = useState<{
    key: number;
    order?: Order;
    error?: string;
  }>();
  const [riders, setRiders] = useState<Rider[]>();
  const [riderError, setRiderError] = useState("");
  const [riderId, setRiderId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest<unknown>(`admin/orders/${id}`, undefined, controller.signal)
      .then(readOrder)
      .then((order) => {
        if (!controller.signal.aborted) setLoaded({ key: reload, order });
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted)
          setLoaded({ key: reload, error: message(e) });
      });
    apiRequest<Rider[]>("admin/riders", undefined, controller.signal)
      .then((value) => {
        if (
          !Array.isArray(value) ||
          value.some(
            (rider) =>
              !Number.isSafeInteger(rider.id) ||
              typeof rider.name !== "string" ||
              typeof rider.email !== "string",
          )
        )
          throw new Error("The rider list could not be read.");
        if (!controller.signal.aborted) {
          setRiders(value);
          setRiderError("");
        }
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setRiderError(message(e));
      });
    return () => controller.abort();
  }, [id, reload]);
  const order = loaded?.key === reload ? loaded.order : undefined;
  const rider = riders?.find((item) => String(item.id) === riderId);
  const closed = order?.status === "DELIVERED" || order?.status === "CANCELLED";
  async function assign(event: FormEvent) {
    event.preventDefault();
    if (!order || !rider || closed || saving || !confirm) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const updated = readOrder(
        await apiRequest(
          `admin/orders/${id}/rider`,
          { riderId: rider.id },
          undefined,
          "PATCH",
        ),
      );
      setLoaded({ key: reload, order: updated });
      setNotice(
        `Order #${id} assigned to ${updated.rider?.name ?? rider.name}.`,
      );
      setConfirm(false);
      setRiderId("");
      onAssigned();
    } catch (e) {
      setError(message(e));
      setConfirm(false);
    } finally {
      setSaving(false);
    }
  }
  if (!order)
    return (
      <div className="space-y-3">
        <p role={loaded?.error ? "alert" : "status"}>
          {loaded?.key === reload && loaded.error
            ? loaded.error
            : "Loading order details..."}
        </p>
        {loaded?.error && (
          <Button
            variant="outline"
            onClick={() => setReload((value) => value + 1)}
          >
            Reload details
          </Button>
        )}
      </div>
    );
  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap justify-between gap-2">
          <h2 className="font-heading text-xl font-bold">Order #{order.id}</h2>
          <StatusBadge status={order.status} />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Checkout #{order.checkoutId} · {dateLabel(order.createdAt)}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg bg-secondary/30 p-4">
          <h3 className="font-semibold">Pickup store</h3>
          <p className="mt-2 text-sm">{order.vendor.businessName}</p>
          <p className="text-sm text-muted-foreground">
            {order.vendor.location?.name}
          </p>
          <p className="text-sm">{order.vendor.phone}</p>
        </div>
        <div className="rounded-lg bg-secondary/30 p-4">
          <h3 className="font-semibold">Deliver to</h3>
          <p className="mt-2 text-sm">{order.checkout.user.name}</p>
          <p className="whitespace-pre-line break-words text-sm text-muted-foreground">
            {order.checkout.deliveryAddress}
          </p>
          <p className="text-sm">{order.checkout.deliveryPhone}</p>
        </div>
      </div>
      <div>
        <h3 className="font-semibold">Ordered items</h3>
        <ul className="mt-2 divide-y">
          {order.items.map((item) => (
            <li
              key={item.id}
              className="flex justify-between gap-3 py-3 text-sm"
            >
              <div>
                <p className="font-medium">{item.productName}</p>
                <p className="text-xs text-muted-foreground">
                  {item.quantity} × {money(item.unitPrice)} / {item.unit}
                </p>
              </div>
              <span className="shrink-0">
                {money(Number(item.unitPrice) * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between border-t pt-3 text-sm font-bold">
          <span>Store subtotal</span>
          <span>{money(order.subtotal)}</span>
        </p>
      </div>
      <form onSubmit={assign} className="space-y-4 rounded-xl border p-4">
        <h3 className="flex items-center gap-2 font-semibold">
          <Bike aria-hidden="true" className="size-5" /> Rider assignment
        </h3>
        <p className="text-sm">
          Current rider: <strong>{order.rider?.name ?? "Unassigned"}</strong>
        </p>
        {notice && (
          <p role="status" className="text-sm text-forest">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {closed ? (
          <p className="text-sm text-muted-foreground">
            This order is {statuses[order.status].toLowerCase()}. Assignment is
            closed.
          </p>
        ) : riderError ? (
          <div>
            <p role="alert" className="text-sm text-destructive">
              {riderError}
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-2"
              onClick={() => setReload((value) => value + 1)}
            >
              Reload riders
            </Button>
          </div>
        ) : !riders ? (
          <p role="status" className="text-sm">
            Loading active riders...
          </p>
        ) : !riders.length ? (
          <p className="text-sm text-muted-foreground">
            No active riders are available. An active account with the Rider
            role is required.
          </p>
        ) : (
          <>
            <label className="block space-y-1 text-sm font-semibold">
              Choose active rider
              <select
                className={field}
                value={riderId}
                disabled={saving}
                onChange={(e) => {
                  setRiderId(e.target.value);
                  setConfirm(false);
                  setError("");
                  setNotice("");
                }}
              >
                <option value="">Select a rider</option>
                {riders.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                    disabled={item.id === order.rider?.id}
                  >
                    {item.name} — {item.email}
                  </option>
                ))}
              </select>
            </label>
            {order.status === "PICKED_UP" && (
              <p className="text-sm text-muted-foreground">
                This order has already been picked up. Confirm the handover
                before changing its rider.
              </p>
            )}
            {confirm && rider ? (
              <div className="space-y-3 rounded-lg bg-secondary/40 p-3">
                <p className="text-sm">
                  {order.rider
                    ? `Replace ${order.rider.name} with ${rider.name}`
                    : `Assign ${rider.name}`}{" "}
                  for order #{id}?
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={saving}>
                    {saving ? "Assigning..." : "Confirm assignment"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving}
                    onClick={() => setConfirm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                disabled={!rider || saving}
                onClick={() => setConfirm(true)}
              >
                {order.rider ? "Change rider" : "Assign rider"}
              </Button>
            )}
          </>
        )}
      </form>
    </div>
  );
}
