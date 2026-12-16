import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { RefreshCw, Search, ShieldCheck, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PortalShell } from "@/components/portals/PortalShell";
import { AccountAvatar } from "@/components/shared/AccountAvatar";
import { apiRequest, useSession } from "@/features/auth/session";
import { adminNavigation } from "./admin-navigation";
import { invalidatePublicProducts } from "@/features/shopper/public-catalogue-cache";

const roles = {
  CONSUMER: "Shopper",
  VENDOR: "Vendor",
  RIDER: "Rider / tasker",
  ADMIN: "Admin",
};
type User = {
  id: number;
  name: string;
  email: string;
  role: keyof typeof roles;
  isActive: boolean;
  createdAt: string;
};
type UserPage = { items: User[]; total: number; page: number; limit: number };
const pageSize = 10;
const field =
  "min-h-11 w-full rounded-lg border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring";
const message = (e: unknown) =>
  e instanceof Error ? e.message : "The request failed. Please try again.";

function readUser(value: unknown): User {
  const user = value as User;
  if (
    !user ||
    !Number.isSafeInteger(user.id) ||
    user.id < 1 ||
    typeof user.name !== "string" ||
    typeof user.email !== "string" ||
    !Object.hasOwn(roles, user.role) ||
    typeof user.isActive !== "boolean" ||
    typeof user.createdAt !== "string"
  )
    throw new Error("User details could not be read. Please refresh.");
  return user;
}
function readPage(value: unknown): UserPage {
  const page = value as UserPage;
  if (
    !page ||
    !Array.isArray(page.items) ||
    !Number.isSafeInteger(page.total) ||
    page.total < 0 ||
    !Number.isSafeInteger(page.page) ||
    page.page < 1 ||
    !Number.isSafeInteger(page.limit) ||
    page.limit < 1
  )
    throw new Error("The user list could not be read. Please try again.");
  return { ...page, items: page.items.map(readUser) };
}
function joined(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Join date unavailable"
    : `Joined ${new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(date)}`;
}

export default function AdminUsersPage() {
  const session = useSession();
  const [params, setParams] = useSearchParams();
  const role = Object.hasOwn(roles, params.get("role") ?? "")
    ? params.get("role")!
    : "";
  const search = params.get("search")?.trim() ?? "";
  const requestedPage = Number(params.get("page"));
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;
  const [draft, setDraft] = useState(search);
  const [reload, setReload] = useState(0);
  const [loaded, setLoaded] = useState<{
    key: string;
    result?: UserPage;
    error?: string;
  }>();
  const [confirmation, setConfirmation] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const key = `${session?.user.id}:${role}:${search}:${page}:${reload}`;
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({
      page: String(page),
      limit: String(pageSize),
    });
    if (role) query.set("role", role);
    if (search) query.set("search", search);
    apiRequest<unknown>(`admin/users?${query}`, undefined, controller.signal)
      .then(readPage)
      .then((result) => {
        if (!controller.signal.aborted) setLoaded({ key, result });
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setLoaded({ key, error: message(e) });
      });
    return () => controller.abort();
  }, [key, page, role, search]);
  const ready = loaded?.key === key;
  const result = ready ? loaded.result : undefined;
  const selected = result?.items.find((user) => user.id === confirmation?.id);
  const pages = Math.max(1, Math.ceil((result?.total ?? 0) / pageSize));
  function navigate(nextRole: string, nextSearch: string, nextPage = 1) {
    setDraft(nextSearch);
    const query = new URLSearchParams();
    if (nextRole) query.set("role", nextRole);
    if (nextSearch.trim()) query.set("search", nextSearch.trim());
    if (nextPage > 1) query.set("page", String(nextPage));
    setConfirmation(null);
    setError("");
    setNotice("");
    setParams(query);
  }
  function submitSearch(event: FormEvent) {
    event.preventDefault();
    navigate(role, draft);
  }
  async function updateAccess() {
    if (
      !selected ||
      !confirmation ||
      saving ||
      selected.isActive !== confirmation.isActive
    )
      return;
    if (selected.id === session?.user.id && selected.isActive) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const updated = readUser(
        await apiRequest(
          `admin/users/${selected.id}`,
          { isActive: !selected.isActive },
          undefined,
          "PATCH",
        ),
      );
      if (updated.id !== selected.id || updated.isActive === selected.isActive)
        throw new Error(
          "The account change could not be confirmed. Refresh before trying again.",
        );
      if (updated.role === "VENDOR") invalidatePublicProducts();
      setNotice(
        `${updated.name}'s account has been ${updated.isActive ? "reactivated" : "suspended"}.`,
      );
      setConfirmation(null);
      setReload((value) => value + 1);
    } catch (e) {
      setError(message(e));
    } finally {
      setSaving(false);
    }
  }
  return (
    <PortalShell
      section="Admin"
      title="Users"
      subtitle="Find accounts and manage access to Chiro."
      nav={adminNavigation}
    >
      <section className="space-y-5 rounded-xl border bg-card p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-xl font-bold">
              <UsersRound aria-hidden="true" className="size-5" /> User accounts
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Search by name or email, or filter by account role.
            </p>
          </div>
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => {
              setConfirmation(null);
              setError("");
              setReload((value) => value + 1);
            }}
          >
            <RefreshCw aria-hidden="true" /> Refresh users
          </Button>
        </div>
        <form
          onSubmit={submitSearch}
          className="flex flex-wrap items-end gap-3"
        >
          <label className="min-w-0 flex-1 basis-56 space-y-1 text-sm font-semibold">
            Search users
            <input
              aria-label="Search users"
              key={search}
              className={field}
              defaultValue={search}
              onChange={(e) => setDraft(e.target.value)}
              disabled={saving}
              placeholder="Name or email"
            />
          </label>
          <label className="w-full space-y-1 text-sm font-semibold sm:w-48">
            Account role
            <select
              aria-label="Account role"
              value={role}
              disabled={saving}
              className={field}
              onChange={(e) => navigate(e.target.value, search)}
            >
              <option value="">All roles</option>
              {Object.entries(roles).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" disabled={saving}>
            <Search aria-hidden="true" /> Search
          </Button>
          {(role || search) && (
            <Button
              type="button"
              variant="ghost"
              disabled={saving}
              onClick={() => {
                setDraft("");
                navigate("", "");
              }}
            >
              Clear filters
            </Button>
          )}
        </form>
        <p className="rounded-lg bg-secondary/40 p-3 text-sm text-muted-foreground">
          Suspension blocks sign-in and protected account actions. Reactivation
          restores access. Account records are retained.
        </p>
      </section>
      {notice && (
        <p
          role="status"
          className="mt-4 rounded-lg bg-secondary p-4 text-sm text-forest"
        >
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-destructive/30 bg-card p-4 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <section
        aria-label="User list"
        className="mt-5 rounded-xl border bg-card p-4 shadow-sm sm:p-6"
      >
        {!ready ? (
          <p role="status">Loading users...</p>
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
          result && (
            <>
              <p className="mb-4 text-sm text-muted-foreground">
                {result.total} matching{" "}
                {result.total === 1 ? "account" : "accounts"}
              </p>
              {!result.items.length ? (
                <div className="space-y-3 py-8 text-center">
                  <p>No users match this search or page.</p>
                  {page > 1 && (
                    <Button
                      variant="outline"
                      onClick={() => navigate(role, search)}
                    >
                      Return to first page
                    </Button>
                  )}
                </div>
              ) : (
                <div className="divide-y">
                  {result.items.map((user) => {
                    const self = user.id === session?.user.id;
                    const confirming =
                      selected?.id === user.id &&
                      confirmation?.isActive === user.isActive;
                    return (
                      <article key={user.id} className="py-5 first:pt-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <AccountAvatar name={user.name} />
                          <div className="min-w-0 flex-1 basis-40">
                            <h3 className="break-words font-semibold">
                              {user.name}{" "}
                              {self && (
                                <span className="text-xs text-muted-foreground">
                                  (You)
                                </span>
                              )}
                            </h3>
                            <p className="break-all text-sm text-muted-foreground">
                              {user.email}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              User #{user.id} · {joined(user.createdAt)}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="rounded-full bg-secondary px-2.5 py-1">
                              {roles[user.role]}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-1 font-semibold ${user.isActive ? "bg-secondary text-forest" : "bg-destructive/10 text-destructive"}`}
                            >
                              {user.isActive ? "Active" : "Suspended"}
                            </span>
                          </div>
                          <Button
                            variant="outline"
                            disabled={saving || (self && user.isActive)}
                            aria-label={`${user.isActive ? "Suspend" : "Reactivate"} ${user.name}`}
                            onClick={() => {
                              setConfirmation(user);
                              setError("");
                              setNotice("");
                            }}
                          >
                            {user.isActive ? "Suspend" : "Reactivate"}
                          </Button>
                        </div>
                        {self && (
                          <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                            <ShieldCheck
                              aria-hidden="true"
                              className="size-3.5"
                            />{" "}
                            You cannot suspend your own account.
                          </p>
                        )}
                        {confirming && (
                          <div className="mt-4 space-y-3 rounded-lg border bg-secondary/30 p-4">
                            <p className="text-sm font-semibold">
                              {user.isActive ? "Suspend" : "Reactivate"}{" "}
                              {user.name}'s account?
                            </p>
                            <p className="break-all text-sm text-muted-foreground">
                              {user.email} · {roles[user.role]}
                            </p>
                            <p className="text-sm">
                              {user.isActive
                                ? "They will be blocked from signing in and using protected account actions until reactivated."
                                : "They will be able to sign in and use their account again."}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <Button disabled={saving} onClick={updateAccess}>
                                {saving
                                  ? "Saving..."
                                  : user.isActive
                                    ? "Confirm suspension"
                                    : "Confirm reactivation"}
                              </Button>
                              <Button
                                variant="outline"
                                disabled={saving}
                                onClick={() => {
                                  setConfirmation(null);
                                  setError("");
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
              {pages > 1 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                  <Button
                    variant="outline"
                    disabled={saving || page === 1}
                    onClick={() => navigate(role, search, page - 1)}
                  >
                    Previous
                  </Button>
                  <span className="text-sm">
                    Page {page} of {pages}
                  </span>
                  <Button
                    variant="outline"
                    disabled={saving || page >= pages}
                    onClick={() => navigate(role, search, page + 1)}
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
