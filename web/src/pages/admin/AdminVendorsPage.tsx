import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, MapPin, RotateCw, Store } from "lucide-react";
import { useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { PortalShell } from "@/components/portals/PortalShell";
import { apiRequest, useSession } from "@/features/auth/session";
import { adminNavigation } from "./admin-navigation";

type VendorStatus = "PENDING" | "APPROVED" | "REJECTED";
type VendorApplication = {
  id: number;
  businessName: string;
  description: string | null;
  phone: string;
  latitude: number;
  longitude: number;
  status: VendorStatus;
  reviewNote: string | null;
  imageUrl: string | null;
  createdAt: string;
  user: { id: number; name: string; email: string };
  location: { id: number; name: string };
};
type VendorPage = {
  items: VendorApplication[];
  total: number;
  page: number;
  limit: number;
};
const statuses: { value: VendorStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];
const pageSize = 10;

function readPage(value: unknown): VendorPage {
  const page = value as VendorPage;
  if (
    !page ||
    !Array.isArray(page.items) ||
    !Number.isSafeInteger(page.total) ||
    page.total < 0 ||
    !Number.isSafeInteger(page.page) ||
    !Number.isSafeInteger(page.limit) ||
    page.items.some(
      (item) =>
        !Number.isSafeInteger(item?.id) ||
        typeof item.businessName !== "string" ||
        !statuses.some((status) => status.value === item.status) ||
        typeof item.user?.name !== "string" ||
        typeof item.user?.email !== "string" ||
        typeof item.location?.name !== "string",
    )
  )
    throw new Error("Vendor applications could not be read. Try again.");
  return page;
}

function messageOf(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function submittedOn(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(date);
}

export default function AdminVendorsPage() {
  const session = useSession();
  const [params, setParams] = useSearchParams();
  const status = statuses.some((item) => item.value === params.get("status"))
    ? (params.get("status") as VendorStatus)
    : "PENDING";
  const requestedPage = Number(params.get("page"));
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;
  const [reload, setReload] = useState(0);
  const [snapshot, setSnapshot] = useState<{
    key: string;
    page?: VendorPage;
    error?: string;
  }>();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const key = [session?.user.id, status, page, reload].join(":");

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<unknown>(
      "admin/vendors?status=" + status + "&page=" + page + "&limit=" + pageSize,
      undefined,
      controller.signal,
    )
      .then(readPage)
      .then((result) => {
        if (!controller.signal.aborted) setSnapshot({ key, page: result });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setSnapshot({ key, error: messageOf(error) });
      });
    return () => controller.abort();
  }, [key, page, status]);

  const ready = snapshot?.key === key;
  const result = ready ? snapshot.page : undefined;
  const selected = result?.items.find((item) => item.id === selectedId);
  const pageCount = result
    ? Math.max(1, Math.ceil(result.total / pageSize))
    : 1;

  function navigate(nextStatus: VendorStatus, nextPage: number) {
    setSelectedId(null);
    setNotice("");
    setParams({ status: nextStatus, page: String(nextPage) });
  }

  return (
    <PortalShell
      section="Admin"
      title="Vendors"
      subtitle="Review new shops before their products appear on Chiro."
      nav={adminNavigation}
    >
      <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
          <div>
            <h2 className="font-heading text-lg font-bold">
              Vendor applications
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review the business, owner and location before deciding.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReload((value) => value + 1)}
          >
            <RotateCw aria-hidden="true" /> Refresh
          </Button>
        </div>
        <nav
          aria-label="Vendor application statuses"
          className="flex gap-1 overflow-x-auto border-b px-3 sm:px-5"
        >
          {statuses.map((item) => (
            <Button
              key={item.value}
              type="button"
              variant="ghost"
              aria-pressed={status === item.value}
              className={
                "rounded-none border-b-2 px-4 text-sm " +
                (status === item.value
                  ? "border-forest text-forest"
                  : "border-transparent text-muted-foreground")
              }
              onClick={() => navigate(item.value, 1)}
            >
              {item.label}
              {status === item.value && result && (
                <span className="ml-1 text-xs">({result.total})</span>
              )}
            </Button>
          ))}
        </nav>
        {notice && (
          <p
            role="status"
            className="mx-4 mt-4 rounded-lg bg-secondary px-4 py-3 text-sm text-foreground sm:mx-6"
          >
            {notice}
          </p>
        )}
        {!ready ? (
          <p role="status" className="p-6 text-sm text-muted-foreground">
            Loading {status.toLowerCase()} vendors...
          </p>
        ) : snapshot.error ? (
          <div className="space-y-3 p-6">
            <p role="alert" className="text-sm text-destructive">
              {snapshot.error}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReload((value) => value + 1)}
            >
              Try again
            </Button>
          </div>
        ) : (
          result && (
            <>
              <div className="grid min-h-80 lg:grid-cols-[minmax(18rem,0.9fr)_minmax(0,1.5fr)]">
                <div
                  className={
                    "border-r-0 lg:border-r " +
                    (selected ? "hidden lg:block" : "")
                  }
                >
                  {result.items.length ? (
                    <ul className="divide-y">
                      {result.items.map((vendor) => (
                        <li key={vendor.id}>
                          <button
                            type="button"
                            aria-pressed={vendor.id === selectedId}
                            className={
                              "w-full p-4 text-left transition hover:bg-secondary/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-forest sm:p-5 " +
                              (vendor.id === selectedId
                                ? "bg-secondary/50"
                                : "")
                            }
                            onClick={() => {
                              setSelectedId(vendor.id);
                              setNotice("");
                            }}
                          >
                            <span className="block font-semibold">
                              {vendor.businessName}
                            </span>
                            <span className="mt-1 block text-sm text-muted-foreground">
                              {vendor.user.name} · {vendor.location.name}
                            </span>
                            <span className="mt-2 block text-xs text-muted-foreground">
                              Applied {submittedOn(vendor.createdAt)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="p-6">
                      <Store
                        aria-hidden="true"
                        className="size-7 text-primary"
                      />
                      <p className="mt-3 font-semibold">
                        No {status.toLowerCase()} vendors
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {status === "PENDING"
                          ? "New applications will appear here for review."
                          : "There are no shops in this status yet."}
                      </p>
                    </div>
                  )}
                </div>
                {selected ? (
                  <ReviewDetails
                    key={selected.id}
                    vendor={selected}
                    onBack={() => setSelectedId(null)}
                    onResolved={(decision) => {
                      setNotice(
                        selected.businessName +
                          (decision === "APPROVED"
                            ? " was approved."
                            : " was rejected."),
                      );
                      setSelectedId(null);
                      setReload((value) => value + 1);
                    }}
                    onRefresh={() => setReload((value) => value + 1)}
                  />
                ) : (
                  <div className="hidden place-items-center p-8 text-center lg:grid">
                    <div>
                      <Store
                        aria-hidden="true"
                        className="mx-auto size-9 text-muted-foreground"
                      />
                      <p className="mt-3 font-semibold">
                        Select a shop to review
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Its application details will appear here.
                      </p>
                    </div>
                  </div>
                )}
              </div>
              {result.total > pageSize && (
                <div className="flex items-center justify-between gap-3 border-t p-4 sm:px-6">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => navigate(status, page - 1)}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {page} of {pageCount}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={page >= pageCount}
                    onClick={() => navigate(status, page + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )
        )}
      </section>
    </PortalShell>
  );
}

function ReviewDetails({
  vendor,
  onBack,
  onResolved,
  onRefresh,
}: {
  vendor: VendorApplication;
  onBack: () => void;
  onResolved: (status: "APPROVED" | "REJECTED") => void;
  onRefresh: () => void;
}) {
  const [decision, setDecision] = useState<"APPROVED" | "REJECTED" | null>(
    null,
  );
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!decision || busy || vendor.status !== "PENDING") return;
    const note = reason.trim();
    if (decision === "REJECTED" && !note) {
      setError("Add a reason before rejecting this application.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const updated = await apiRequest<VendorApplication>(
        "admin/vendors/" + vendor.id,
        {
          status: decision,
          ...(decision === "REJECTED" ? { reviewNote: note } : {}),
        },
        undefined,
        "PATCH",
      );
      if (updated.id !== vendor.id || updated.status !== decision)
        throw new Error(
          "The decision could not be confirmed. Refresh the list.",
        );
      onResolved(decision);
    } catch (caught) {
      setError(messageOf(caught));
      onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label={vendor.businessName + " application"}
      className="min-w-0 space-y-6 p-4 sm:p-6"
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="lg:hidden"
        onClick={onBack}
      >
        <ArrowLeft aria-hidden="true" /> All vendors
      </Button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Application #{vendor.id}
          </p>
          <h3 className="mt-1 font-heading text-xl font-bold">
            {vendor.businessName}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Applied {submittedOn(vendor.createdAt)}
          </p>
        </div>
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-foreground">
          {statuses.find((item) => item.value === vendor.status)?.label}
        </span>
      </div>
      {vendor.imageUrl?.startsWith("https://") && (
        <img
          src={vendor.imageUrl}
          alt={vendor.businessName + " store"}
          className="aspect-[16/7] max-h-64 w-full rounded-lg object-cover"
        />
      )}
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <Detail label="Owner" value={vendor.user.name} />
        <Detail label="Email" value={vendor.user.email} />
        <Detail label="Business phone" value={vendor.phone} />
        <Detail label="Area" value={vendor.location.name} />
      </dl>
      <div className="rounded-lg bg-secondary/40 p-4">
        <h4 className="text-sm font-semibold">About the business</h4>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
          {vendor.description?.trim() || "No description provided."}
        </p>
      </div>
      <div className="flex items-start gap-2 text-sm text-muted-foreground">
        <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          Submitted coordinates: {vendor.latitude}, {vendor.longitude}. Confirm
          these match the business location before approval.
        </span>
      </div>
      {vendor.status === "REJECTED" && vendor.reviewNote && (
        <div className="rounded-lg border p-4 text-sm">
          <h4 className="font-semibold">Reason for rejection</h4>
          <p className="mt-1 whitespace-pre-wrap">{vendor.reviewNote}</p>
        </div>
      )}
      {vendor.status === "PENDING" && (
        <div className="border-t pt-5">
          <h4 className="font-semibold">Review decision</h4>
          <p className="mt-1 text-sm text-muted-foreground">
            Approval lets this vendor publish products. The current workflow
            cannot reverse a decision.
          </p>
          {!decision ? (
            <div className="mt-4 flex flex-wrap gap-3">
              <Button
                type="button"
                variant="marketplace"
                size="touch"
                onClick={() => {
                  setDecision("APPROVED");
                  setError("");
                }}
              >
                Approve vendor
              </Button>
              <Button
                type="button"
                variant="outline"
                size="touch"
                onClick={() => {
                  setDecision("REJECTED");
                  setError("");
                }}
              >
                Reject application
              </Button>
            </div>
          ) : (
            <form
              onSubmit={(event) => void submit(event)}
              className="mt-4 space-y-4 rounded-lg border p-4"
            >
              <p className="font-semibold">
                {decision === "APPROVED"
                  ? "Confirm approval"
                  : "Confirm rejection"}
              </p>
              {decision === "REJECTED" && (
                <div className="space-y-2">
                  <label
                    htmlFor="review-reason"
                    className="block text-sm font-medium"
                  >
                    Reason for rejection
                  </label>
                  <textarea
                    id="review-reason"
                    required
                    maxLength={500}
                    rows={4}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    disabled={busy}
                    className="w-full rounded-lg border bg-background p-3 text-sm focus-visible:outline-2 focus-visible:outline-forest"
                    placeholder="Explain what needs to be corrected."
                  />
                  <p className="text-xs text-muted-foreground">
                    The vendor can see this reason.
                  </p>
                </div>
              )}
              <p className="text-sm text-muted-foreground">
                This decision cannot be changed through the current admin API.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  size="touch"
                  variant={
                    decision === "APPROVED" ? "marketplace" : "destructive"
                  }
                  disabled={busy || (decision === "REJECTED" && !reason.trim())}
                >
                  {busy
                    ? "Saving..."
                    : decision === "APPROVED"
                      ? "Confirm approval"
                      : "Confirm rejection"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="touch"
                  disabled={busy}
                  onClick={() => {
                    setDecision(null);
                    setError("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words font-medium">
        {value || "Not provided"}
      </dd>
    </div>
  );
}
