
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  Check,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Truck,
  UserRound,
  Wallet,
  RefreshCw,
} from "lucide-react";
import { PortalShell } from "@/components/portals/PortalShell";
import { apiRequest, useSession } from "@/features/auth/session";

type ApiOrder = {
  id: number;
  status: "PENDING" | "READY" | "PICKED_UP" | "DELIVERED" | "CANCELLED";
  subtotal: string | number;
  deliveredAt: string | null;
  createdAt: string;
  vendor: {
    id: number;
    businessName: string;
    phone: string | null;
    latitude: number | null;
    longitude: number | null;
    location: { name: string } | null;
  };
  rider: { id: number; name: string } | null;
  checkout: {
    id: number;
    deliveryAddress: string;
    deliveryPhone: string;
    user: { id: number; name: string } | null;
  };
  items: {
    id: number;
    productName: string;
    quantity: number;
    unitPrice: string | number;
  }[];
};

type TaskStatus =
  | "available"
  | "accepted"
  | "pending"
  | "picked-up"
  | "delivered"
  | "cancelled";

type Task = {
  id: string;
  order: string;
  vendor: string;
  customer: string;
  pickup: string;
  dropoff: string;
  fee: number | null;
  distance: string;
  status: TaskStatus;
  date: string;
  phone: string;
  vendorPhone: string;
  items: ApiOrder["items"];
};

function formatDate(value: string | null | undefined) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function mapOrder(order: ApiOrder): Task {
  let status: TaskStatus;

  switch (order.status) {
    case "READY":
      status = "accepted";
      break;
    case "PICKED_UP":
      status = "picked-up";
      break;
    case "DELIVERED":
      status = "delivered";
      break;
    case "CANCELLED":
      status = "cancelled";
      break;
    default:
      status = "pending";
  }

  return {
    id: String(order.id),
    order: `Order #${order.id}`,
    vendor: order.vendor?.businessName ?? "Vendor not provided",
    customer: order.checkout?.user?.name ?? "Customer not provided",
    pickup:
      order.vendor?.location?.name ?? "Pickup location not provided",
    dropoff:
      order.checkout?.deliveryAddress ?? "Delivery address not provided",
    fee: null,
    distance: "Not provided",
    status,
    date: formatDate(order.deliveredAt ?? order.createdAt),
    phone: order.checkout?.deliveryPhone ?? "",
    vendorPhone: order.vendor?.phone ?? "",
    items: order.items ?? [],
  };
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

export function TaskerPortal() {
  const location = useLocation();
  const navigate = useNavigate();
  const session = useSession();

  const [assignedTasks, setAssignedTasks] = useState<Task[]>([]);
  const [availableTasks, setAvailableTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [availableError, setAvailableError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [actionTaskId, setActionTaskId] = useState<string | null>(null);

  const view = location.pathname.endsWith("/tasks")
    ? "tasks"
    : location.pathname.endsWith("/history")
      ? "history"
      : "overview";

  const loadDeliveries = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");
    setAvailableError("");

    const [assignedResult, availableResult] = await Promise.allSettled([
      apiRequest<ApiOrder[]>("rider/deliveries"),
      apiRequest<ApiOrder[]>("rider/deliveries/available"),
    ]);

    if (assignedResult.status === "fulfilled") {
      const orders = assignedResult.value;
      setAssignedTasks(
        Array.isArray(orders) ? orders.map(mapOrder) : [],
      );
    } else {
      setError(getErrorMessage(assignedResult.reason));
    }

    if (availableResult.status === "fulfilled") {
      const orders = availableResult.value;

      setAvailableTasks(
        Array.isArray(orders)
          ? orders.map((order) => ({
              ...mapOrder(order),
              status: "available" as const,
            }))
          : [],
      );
    } else {
      setAvailableTasks([]);
      setAvailableError(
        "Available tasks cannot be loaded yet. The backend available-deliveries endpoint may still be under development.",
      );
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void loadDeliveries();
  }, [loadDeliveries]);

  const activeTask = useMemo(
    () =>
      assignedTasks.find(
        (task) =>
          task.status === "pending" ||
          task.status === "accepted" ||
          task.status === "picked-up",
      ),
    [assignedTasks],
  );

  const history = useMemo(
    () =>
      assignedTasks.filter((task) => task.status === "delivered"),
    [assignedTasks],
  );

  const available = availableTasks.filter(
    (task) => task.status === "available",
  );

  const activeCount = assignedTasks.filter(
    (task) =>
      task.status === "pending" ||
      task.status === "accepted" ||
      task.status === "picked-up",
  ).length;

  const acceptTask = async (id: string) => {
    if (activeCount > 0 || actionTaskId) return;

    setActionError("");
    setSuccessMessage("");
    setActionTaskId(id);

    try {
      await apiRequest<ApiOrder>(
        `rider/deliveries/${id}/accept`,
        {},
      );

      setSuccessMessage("Task accepted successfully.");
      await loadDeliveries(true);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setActionTaskId(null);
    }
  };

  const advanceTask = async () => {
    if (!activeTask || actionTaskId) return;

    if (
      activeTask.status !== "accepted" &&
      activeTask.status !== "picked-up"
    ) {
      return;
    }

    const id = activeTask.id;
    const endpoint =
      activeTask.status === "accepted"
        ? `rider/deliveries/${id}/picked-up`
        : `rider/deliveries/${id}/delivered`;

    setActionError("");
    setSuccessMessage("");
    setActionTaskId(id);

    try {
      await apiRequest<ApiOrder>(
        endpoint,
        undefined,
        undefined,
        "PATCH",
      );

      setSuccessMessage(
        activeTask.status === "accepted"
          ? "Pickup confirmed successfully."
          : "Delivery completed successfully.",
      );

      await loadDeliveries(true);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setActionTaskId(null);
    }
  };

  const totalCompleted = history.length;

  return (
    <PortalShell
      section="Tasker"
      title="Tasker dashboard"
      subtitle="Manage your delivery tasks, one active delivery at a time."
      nav={[
        { to: "/tasker", label: "Overview", end: true },
        { to: "/tasker/tasks", label: "Available tasks" },
        { to: "/tasker/history", label: "Delivery history" },
      ]}
    >
      {/* Tasker profile */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce8d9] bg-[#f0f6ee] px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-white text-forest">
            <UserRound className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">Tasker profile</p>
            <p className="text-xs text-[#708075]">
              {session?.user.name ?? "Tasker"}
              {" · "}
              {session?.user.email ?? "Signed-in account"}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#28744e]">
          <span className="size-1.5 rounded-full bg-[#3a9b67]" />
          {activeCount > 0 ? "On delivery" : "Available for tasks"}
        </span>
      </div>

      {/* Notifications */}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          Could not load assigned deliveries: {error}
        </div>
      )}

      {actionError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {actionError}
        </div>
      )}

      {successMessage && (
        <div className="mb-4 rounded-lg border border-[#dce8d9] bg-[#f0f6ee] px-4 py-3 text-xs text-[#28744e]">
          {successMessage}
        </div>
      )}

      {/* Dashboard metrics */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric
          icon={<Truck className="size-4" />}
          label="Available tasks"
          value={loading ? "..." : String(available.length)}
          note="Ready for acceptance"
        />

        <Metric
          icon={<PackageCheck className="size-4" />}
          label="Completed deliveries"
          value={loading ? "..." : String(totalCompleted)}
          note="From your delivery history"
        />

        <Metric
          icon={<Wallet className="size-4" />}
          label="Earnings"
          value="Not available"
          note="Delivery fee data not yet provided"
        />
      </div>

      {/* Refresh */}
      <div className="mt-4 flex justify-end">
        <button
          onClick={() => void loadDeliveries(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-[#dce8d9] bg-white px-3 py-2 text-xs font-semibold text-forest hover:bg-[#f7f9f6] disabled:opacity-50"
        >
          <RefreshCw
            className={`size-3.5 ${
              refreshing ? "animate-spin" : ""
            }`}
          />
          Refresh tasks
        </button>
      </div>

      {/* OVERVIEW */}
      {view === "overview" && (
        <>
          <div className="mt-7 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">Current task</h2>
              <p className="mt-0.5 text-xs text-[#829087]">
                You can only hold one active task at a time.
              </p>
            </div>

            <button
              onClick={() => navigate("/tasker/tasks")}
              className="text-xs font-semibold text-forest hover:underline"
            >
              Browse tasks →
            </button>
          </div>

          {loading ? (
            <LoadingMessage message="Loading your deliveries..." />
          ) : activeTask ? (
            <div className="mt-3 rounded-xl border border-[#dce8d9] bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#829087]">
                    {activeTask.order}
                  </p>
                  <p className="mt-1 text-base font-bold">
                    {activeTask.vendor}
                  </p>
                </div>

                <Status status={activeTask.status} />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Address
                  icon={<MapPin className="size-4" />}
                  label="Pickup"
                  value={activeTask.pickup}
                />

                <Address
                  icon={<MapPin className="size-4" />}
                  label="Drop-off"
                  value={activeTask.dropoff}
                />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Address
                  icon={<UserRound className="size-4" />}
                  label="Customer"
                  value={activeTask.customer}
                />

                <Address
                  icon={<PackageCheck className="size-4" />}
                  label="Order items"
                  value={
                    activeTask.items.length
                      ? activeTask.items
                          .map(
                            (item) =>
                              `${item.productName} × ${item.quantity}`,
                          )
                          .join(", ")
                      : "No item details available"
                  }
                />
              </div>

              {activeTask.phone && (
                <p className="mt-3 text-xs text-[#708075]">
                  Customer phone: {activeTask.phone}
                </p>
              )}

              {activeTask.status === "pending" && (
                <p className="mt-4 rounded-lg bg-[#fff6e8] px-3 py-2.5 text-xs text-[#8a5b18]">
                  This order has been assigned to you, but the vendor has
                  not marked it ready for collection yet.
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0eb] pt-4">
                <p className="text-sm font-semibold">
                  Delivery fee: Not provided
                </p>

                <button
                  onClick={advanceTask}
                  disabled={
                    activeTask.status === "pending" ||
                    actionTaskId === activeTask.id
                  }
                  className="rounded-lg bg-forest px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#10392e] disabled:cursor-not-allowed disabled:bg-[#b9c5bc]"
                >
                  {actionTaskId === activeTask.id
                    ? "Updating..."
                    : activeTask.status === "pending"
                      ? "Waiting for vendor"
                      : activeTask.status === "accepted"
                        ? "Confirm pickup"
                        : "Mark as delivered"}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-3 rounded-xl border border-dashed border-[#d8dfd7] bg-white p-6 text-center">
              <ShieldCheck className="mx-auto size-7 text-[#7b9a80]" />

              <p className="mt-2 text-sm font-semibold">
                No active task
              </p>

              <p className="mt-1 text-xs text-[#829087]">
                Accept one available task to begin. Other tasks will be
                locked until you finish it.
              </p>

              <button
                onClick={() => navigate("/tasker/tasks")}
                className="mt-3 rounded-lg bg-forest px-4 py-2 text-xs font-semibold text-white"
              >
                View available tasks
              </button>
            </div>
          )}

          {/* Previous deliveries */}
          <div className="mt-8 flex items-end justify-between">
            <div>
              <h2 className="text-base font-bold">
                Previous deliveries
              </h2>
              <p className="mt-0.5 text-xs text-[#829087]">
                Your most recent completed tasks.
              </p>
            </div>

            <button
              onClick={() => navigate("/tasker/history")}
              className="text-xs font-semibold text-forest hover:underline"
            >
              View all →
            </button>
          </div>

          <div className="mt-3 overflow-x-auto rounded-xl border border-[#e5eae3] bg-white">
            <table className="w-full min-w-170 text-left text-xs">
              <thead className="bg-[#f7f9f6] text-[10px] uppercase tracking-wider text-[#849087]">
                <tr>
                  {[
                    "Order",
                    "Vendor",
                    "Drop-off",
                    "Completed",
                    "Fee",
                    "Status",
                  ].map((heading) => (
                    <th key={heading} className="px-4 py-3 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {history.slice(0, 4).map((task) => (
                  <tr key={task.id} className="border-t border-[#edf0eb]">
                    <td className="px-4 py-3 font-semibold">
                      {task.order}
                    </td>
                    <td className="px-4 py-3">{task.vendor}</td>
                    <td className="px-4 py-3">{task.dropoff}</td>
                    <td className="px-4 py-3 text-[#77847a]">
                      {task.date}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      Not provided
                    </td>
                    <td className="px-4 py-3">
                      <Status status="delivered" />
                    </td>
                  </tr>
                ))}

                {!loading && history.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-[#829087]"
                    >
                      No completed deliveries yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* AVAILABLE TASKS */}
      {view === "tasks" && (
        <>
          <div className="mt-7 flex items-end justify-between">
            <div>
              <h2 className="text-base font-bold">Available tasks</h2>
              <p className="mt-0.5 text-xs text-[#829087]">
                Review the route and details before accepting.
              </p>
            </div>

            <span className="text-xs text-[#829087]">
              {available.length} tasks
            </span>
          </div>

          {activeTask && (
            <p className="mt-3 rounded-lg bg-[#fff6e8] px-3 py-2.5 text-xs text-[#8a5b18]">
              You already have an active task ({activeTask.order}).
              Complete it before accepting another.
            </p>
          )}

          {availableError && (
            <p className="mt-3 rounded-lg border border-[#eadfc8] bg-[#fff9ee] px-3 py-2.5 text-xs text-[#8a5b18]">
              {availableError}
            </p>
          )}

          <div className="mt-3 overflow-x-auto rounded-xl border border-[#e5eae3] bg-white">
            <table className="w-full min-w-190 text-left text-xs">
              <thead className="bg-[#f7f9f6] text-[10px] uppercase tracking-wider text-[#849087]">
                <tr>
                  {[
                    "Order / vendor",
                    "Pickup",
                    "Drop-off",
                    "Distance",
                    "Task fee",
                    "Action",
                  ].map((heading) => (
                    <th key={heading} className="px-4 py-3 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {available.map((task) => (
                  <tr key={task.id} className="border-t border-[#edf0eb]">
                    <td className="px-4 py-3">
                      <b className="block">{task.order}</b>
                      <span className="mt-0.5 block text-[#829087]">
                        {task.vendor}
                      </span>
                    </td>

                    <td className="px-4 py-3">{task.pickup}</td>
                    <td className="px-4 py-3">{task.dropoff}</td>
                    <td className="px-4 py-3">{task.distance}</td>

                    <td className="px-4 py-3 font-semibold">
                      Not provided
                    </td>

                    <td className="px-4 py-3">
                      <button
                        disabled={
                          activeCount > 0 ||
                          actionTaskId === task.id ||
                          actionTaskId !== null
                        }
                        onClick={() => void acceptTask(task.id)}
                        className="rounded-md bg-forest px-3 py-2 text-[11px] font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#b9c5bc]"
                      >
                        {actionTaskId === task.id
                          ? "Accepting..."
                          : "Accept task"}
                      </button>
                    </td>
                  </tr>
                ))}

                {!loading && available.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-[#829087]"
                    >
                      No new tasks available right now.
                    </td>
                  </tr>
                )}

                {loading && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-[#829087]"
                    >
                      Loading available tasks...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* DELIVERY HISTORY */}
      {view === "history" && (
        <>
          <div className="mt-7">
            <h2 className="text-base font-bold">Delivery history</h2>
            <p className="mt-0.5 text-xs text-[#829087]">
              A record of your completed deliveries.
            </p>
          </div>

          <div className="mt-3 overflow-x-auto rounded-xl border border-[#e5eae3] bg-white">
            <table className="w-full min-w-170 text-left text-xs">
              <thead className="bg-[#f7f9f6] text-[10px] uppercase tracking-wider text-[#849087]">
                <tr>
                  {[
                    "Order",
                    "Vendor",
                    "Customer",
                    "Drop-off",
                    "Date",
                    "Fee",
                  ].map((heading) => (
                    <th key={heading} className="px-4 py-3 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {history.map((task) => (
                  <tr key={task.id} className="border-t border-[#edf0eb]">
                    <td className="px-4 py-3 font-semibold">
                      {task.order}
                    </td>
                    <td className="px-4 py-3">{task.vendor}</td>
                    <td className="px-4 py-3">{task.customer}</td>
                    <td className="px-4 py-3">{task.dropoff}</td>
                    <td className="px-4 py-3 text-[#77847a]">
                      {task.date}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      Not provided
                    </td>
                  </tr>
                ))}

                {!loading && history.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-[#829087]"
                    >
                      No completed deliveries yet.
                    </td>
                  </tr>
                )}

                {loading && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-[#829087]"
                    >
                      Loading delivery history...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </PortalShell>
  );
}

function LoadingMessage({ message }: { message: string }) {
  return (
    <div className="mt-3 rounded-xl border border-dashed border-[#d8dfd7] bg-white p-6 text-center text-xs text-[#829087]">
      {message}
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  note,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-xl border border-[#e5eae3] bg-white p-4">
      <div className="flex items-center gap-2 text-[#748278]">
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="mt-3 font-heading text-2xl font-bold">{value}</p>
      <p className="mt-1 text-[10px] text-[#8a968d]">{note}</p>
    </div>
  );
}

function Address({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-2 rounded-lg bg-[#f7f9f6] p-3">
      <span className="text-[#6c8a70]">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#879389]">
          {label}
        </p>
        <p className="mt-0.5 break-words text-xs font-semibold">
          {value}
        </p>
      </div>
    </div>
  );
}

function Status({ status }: { status: TaskStatus }) {
  const labels: Record<TaskStatus, string> = {
    available: "Available",
    accepted: "Ready for pickup",
    pending: "Waiting for vendor",
    "picked-up": "Picked up",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };

  const style =
    status === "delivered"
      ? "bg-[#eaf5ed] text-[#28744e]"
      : status === "available"
        ? "bg-[#f2f4f1] text-[#657168]"
        : status === "cancelled"
          ? "bg-red-50 text-red-700"
          : "bg-[#edf3fb] text-[#416b9c]";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${style}`}
    >
      {status === "delivered" && <Check className="size-3" />}
      {labels[status]}
    </span>
  );
}
