import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Plus,
  RotateCw,
  Search,
  Trash2,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { apiRequest, useSession } from "@/features/auth/session";

type ServiceCategory = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  parentId: number | null;
  _count: { children: number };
};
const sorter = new Intl.Collator("en-KE", {
  sensitivity: "base",
  numeric: true,
});
const inputClass =
  "min-h-11 w-full rounded-lg border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-forest";

function readCategory(value: unknown): ServiceCategory {
  const row = value as ServiceCategory;
  if (
    !row ||
    !Number.isSafeInteger(row.id) ||
    row.id < 1 ||
    typeof row.name !== "string" ||
    typeof row.slug !== "string" ||
    (row.description !== null && typeof row.description !== "string") ||
    typeof row.isActive !== "boolean" ||
    (row.parentId !== null && !Number.isSafeInteger(row.parentId)) ||
    !Number.isSafeInteger(row._count?.children)
  )
    throw new Error("The service categories could not be read. Try again.");
  return row;
}
function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "The category could not be saved.";
}
function sortCategories(rows: ServiceCategory[]) {
  return [...rows].sort(
    (a, b) => sorter.compare(a.name, b.name) || a.id - b.id,
  );
}

export function AdminServiceCategories() {
  const session = useSession();
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{
    key: string;
    categories?: ServiceCategory[];
    error?: string;
  }>();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [addingParentId, setAddingParentId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const key = `${session?.user.id}:${attempt}`;
  useEffect(() => {
    const controller = new AbortController();
    apiRequest<unknown>(
      "admin/service-categories",
      undefined,
      controller.signal,
    )
      .then((value) => {
        if (!Array.isArray(value))
          throw new Error(
            "The service categories could not be read. Try again.",
          );
        return value.map(readCategory);
      })
      .then((categories) => {
        if (!controller.signal.aborted) setLoaded({ key, categories });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoaded({ key, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [key]);
  const ready = loaded?.key === key;
  const categories = ready ? loaded.categories : undefined;
  const selected = categories?.find((row) => row.id === selectedId);
  const parents = sortCategories(
    categories?.filter((row) => row.parentId === null) ?? [],
  );
  const query = search.trim().toLocaleLowerCase();
  function refresh() {
    setAttempt((value) => value + 1);
  }
  function choose(category: ServiceCategory) {
    setSelectedId(category.id);
    setAdding(false);
    setNotice("");
  }
  function saved(
    id: number,
    name: string,
    parentId: number | null,
    created: boolean,
  ) {
    setAdding(false);
    setSelectedId(id);
    if (parentId !== null)
      setExpanded((current) => new Set(current).add(parentId));
    setNotice(`${name} ${created ? "added" : "saved"}.`);
    refresh();
  }
  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
        <div>
          <h2 className="font-heading text-lg font-bold">Service categories</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Group services, then add subcategories such as Laundry → Wash &
            fold.
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            <RotateCw aria-hidden="true" /> Refresh
          </Button>
          <Button
            type="button"
            variant="marketplace"
            size="sm"
            onClick={() => {
              setAdding(true);
              setAddingParentId(null);
              setSelectedId(null);
              setNotice("");
            }}
          >
            <Plus aria-hidden="true" /> Add category
          </Button>
        </div>
      </div>
      <p className="mx-4 mb-4 rounded-lg bg-secondary/60 px-4 py-3 text-sm text-forest sm:mx-6">
        This manages the new service taxonomy. Find services still shows preview
        listings until live service publishing is connected.
      </p>
      {notice && (
        <p
          role="status"
          className="mx-4 mb-4 rounded-lg bg-market-paper p-3 text-sm sm:mx-6"
        >
          {notice}
        </p>
      )}
      {!ready ? (
        <p role="status" className="border-t p-6 text-sm">
          Loading service categories...
        </p>
      ) : loaded.error ? (
        <div className="space-y-3 border-t p-6">
          <p role="alert" className="text-sm text-destructive">
            {loaded.error}
          </p>
          <Button type="button" variant="outline" onClick={refresh}>
            Try again
          </Button>
        </div>
      ) : (
        categories && (
          <div className="grid border-t lg:min-h-96 lg:grid-cols-[minmax(16rem,0.9fr)_minmax(0,1.4fr)]">
            <div
              className={
                "bg-market-paper/40 lg:border-r " +
                (selected || adding ? "hidden lg:block" : "")
              }
            >
              <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-5">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-forest">
                  Service groups
                </p>
                <span className="text-xs text-muted-foreground">
                  {parents.length} total
                </span>
              </div>
              <div className="relative px-3 pb-3 sm:px-4">
                <Search
                  aria-hidden="true"
                  className="absolute left-6 top-3 size-4 text-muted-foreground sm:left-7"
                />
                <input
                  aria-label="Search service categories"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Find a service category"
                  className={inputClass + " pl-10"}
                />
              </div>
              <div className="max-h-[min(34rem,65dvh)] space-y-3 overflow-y-auto overscroll-contain px-3 pb-4 sm:px-4">
                {parents.map((parent) => {
                  const children = sortCategories(
                    categories.filter((row) => row.parentId === parent.id),
                  );
                  const parentMatches = parent.name
                    .toLocaleLowerCase()
                    .includes(query);
                  const matchingChildren =
                    query && !parentMatches
                      ? children.filter((row) =>
                          row.name.toLocaleLowerCase().includes(query),
                        )
                      : children;
                  if (query && !parentMatches && !matchingChildren.length)
                    return null;
                  const open = Boolean(query) || expanded.has(parent.id);
                  return (
                    <div
                      key={parent.id}
                      className="overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-forest/10"
                    >
                      <div className="flex items-center gap-1 bg-secondary/50 p-2">
                        <CategoryChoice
                          category={parent}
                          selected={selectedId === parent.id}
                          onClick={() => choose(parent)}
                          count={children.length}
                        />
                        {children.length > 0 && !query && (
                          <button
                            type="button"
                            aria-label={`${open ? "Collapse" : "Expand"} ${parent.name}`}
                            aria-expanded={open}
                            aria-controls={`service-children-${parent.id}`}
                            onClick={() =>
                              setExpanded((current) => {
                                const next = new Set(current);
                                if (next.has(parent.id)) next.delete(parent.id);
                                else next.add(parent.id);
                                return next;
                              })
                            }
                            className="grid size-11 shrink-0 place-items-center rounded-xl text-forest hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-forest"
                          >
                            <ChevronRight
                              aria-hidden="true"
                              className={`size-4 transition-transform ${open ? "rotate-90" : ""}`}
                            />
                          </button>
                        )}
                      </div>
                      {open && matchingChildren.length > 0 && (
                        <div
                          id={`service-children-${parent.id}`}
                          className="space-y-1 p-2 pl-5"
                        >
                          {matchingChildren.map((child) => (
                            <CategoryChoice
                              key={child.id}
                              category={child}
                              selected={selectedId === child.id}
                              onClick={() => choose(child)}
                              parentActive={parent.isActive}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                {!parents.length && (
                  <p className="rounded-xl bg-card p-5 text-sm text-muted-foreground">
                    No service categories yet. Add the first group.
                  </p>
                )}
                {parents.length > 0 &&
                  query &&
                  !parents.some(
                    (parent) =>
                      parent.name.toLocaleLowerCase().includes(query) ||
                      categories.some(
                        (row) =>
                          row.parentId === parent.id &&
                          row.name.toLocaleLowerCase().includes(query),
                      ),
                  ) && (
                    <p className="rounded-xl bg-card p-5 text-sm text-muted-foreground">
                      No service categories match that search.
                    </p>
                  )}
              </div>
            </div>
            {adding ? (
              <ServiceCategoryEditor
                key={`new-${addingParentId}`}
                categories={categories}
                defaultParentId={addingParentId}
                onBack={() => setAdding(false)}
                onSaved={(id, name, parentId) =>
                  saved(id, name, parentId, true)
                }
              />
            ) : selected ? (
              <ServiceCategoryEditor
                key={selected.id}
                category={selected}
                categories={categories}
                onBack={() => setSelectedId(null)}
                onAddChild={
                  selected.parentId === null
                    ? () => {
                        setAddingParentId(selected.id);
                        setAdding(true);
                        setSelectedId(null);
                      }
                    : undefined
                }
                onSaved={(id, name, parentId) =>
                  saved(id, name, parentId, false)
                }
                onRemoved={() => {
                  setSelectedId(null);
                  setNotice(`${selected.name} deleted.`);
                  refresh();
                }}
              />
            ) : (
              <div className="hidden place-items-center p-8 text-center lg:grid">
                <div>
                  <Wrench
                    aria-hidden="true"
                    className="mx-auto size-9 text-muted-foreground"
                  />
                  <p className="mt-3 font-semibold">Choose a service group</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Edit a group or add its subcategories.
                  </p>
                </div>
              </div>
            )}
          </div>
        )
      )}
    </section>
  );
}

function CategoryChoice({
  category,
  selected,
  onClick,
  count,
  parentActive = true,
}: {
  category: ServiceCategory;
  selected: boolean;
  onClick: () => void;
  count?: number;
  parentActive?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={
        "flex min-h-12 w-full min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-forest " +
        (selected ? "bg-forest text-white" : "hover:bg-secondary/65")
      }
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">
          {category.name}
        </span>
        <span
          className={
            "block text-xs " +
            (selected ? "text-white/75" : "text-muted-foreground")
          }
        >
          {category.parentId === null
            ? `${count ?? 0} ${(count ?? 0) === 1 ? "subcategory" : "subcategories"}`
            : "Subcategory"}{" "}
          ·{" "}
          {category.isActive && !parentActive
            ? "Hidden by parent"
            : category.isActive
              ? "Active"
              : "Inactive"}
        </span>
      </span>
    </button>
  );
}

function ServiceCategoryEditor({
  category,
  categories,
  defaultParentId = null,
  onBack,
  onAddChild,
  onSaved,
  onRemoved,
}: {
  category?: ServiceCategory;
  categories: ServiceCategory[];
  defaultParentId?: number | null;
  onBack: () => void;
  onAddChild?: () => void;
  onSaved: (id: number, name: string, parentId: number | null) => void;
  onRemoved?: () => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [parentId, setParentId] = useState(
    String(category?.parentId ?? defaultParentId ?? ""),
  );
  const [active, setActive] = useState(category?.isActive ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [typedName, setTypedName] = useState("");
  const parent = categories.find(
    (row) => row.id === (category?.parentId ?? Number(parentId)),
  );
  const parents = sortCategories(
    categories.filter((row) => row.parentId === null),
  );
  const childCount = category?._count.children ?? 0;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const nextName = name.trim();
    if (!nextName) return setError("Enter a category name.");
    const chosenParent =
      category?.parentId ?? (parentId ? Number(parentId) : null);
    if (
      categories.some(
        (row) =>
          row.id !== category?.id &&
          row.parentId === chosenParent &&
          row.name.toLocaleLowerCase() === nextName.toLocaleLowerCase(),
      )
    )
      return setError("A service category with this name already exists here.");
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest<{
        id: number;
        name: string;
        parentId: number | null;
      }>(
        category
          ? `admin/service-categories/${category.id}`
          : "admin/service-categories",
        {
          name: nextName,
          description: description.trim() || null,
          isActive: active,
          ...(category ? {} : { parentId: chosenParent }),
        },
        undefined,
        category ? "PATCH" : undefined,
      );
      if (!Number.isSafeInteger(result?.id) || typeof result.name !== "string")
        throw new Error("The change could not be confirmed. Refresh the list.");
      onSaved(result.id, result.name, result.parentId);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!category || childCount || typedName !== category.name || busy) return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(
        `admin/service-categories/${category.id}`,
        undefined,
        undefined,
        "DELETE",
      );
      onRemoved?.();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-w-0 space-y-6 p-4 sm:p-6">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="lg:hidden"
        onClick={onBack}
      >
        <ArrowLeft aria-hidden="true" /> Back to categories
      </Button>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {category?.parentId || parentId
            ? "Service subcategory"
            : "Service category"}
        </p>
        <h3 className="mt-1 font-heading text-xl font-bold">
          {category?.name ?? "Add service category"}
        </h3>
      </div>
      {onAddChild && (
        <Button type="button" variant="outline" onClick={onAddChild}>
          <Plus aria-hidden="true" /> Add subcategory
        </Button>
      )}
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        {!category && (
          <label className="block space-y-2 text-sm font-medium">
            <span>Place under</span>
            <select
              value={parentId}
              onChange={(event) => setParentId(event.target.value)}
              className={inputClass}
              disabled={busy}
            >
              <option value="">Top-level service category</option>
              {parents.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {category && parent && (
          <p className="text-sm text-muted-foreground">Under {parent.name}</p>
        )}
        <label className="block space-y-2 text-sm font-medium">
          <span>Name</span>
          <input
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
            required
            minLength={2}
            maxLength={60}
            disabled={busy}
            className={inputClass}
            placeholder="e.g. Laundry & dry cleaning"
          />
        </label>
        <label className="block space-y-2 text-sm font-medium">
          <span>Short description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={300}
            rows={3}
            disabled={busy}
            className={inputClass + " py-3"}
            placeholder="What can people find here?"
          />
        </label>
        <div className="flex items-start gap-3 rounded-lg bg-market-paper/60 p-3 text-sm">
          <Checkbox
            id="service-category-active"
            checked={active}
            onCheckedChange={(value) => setActive(value === true)}
            disabled={busy}
            className="mt-0.5"
          />
          <label htmlFor="service-category-active" className="cursor-pointer">
            <span className="block font-semibold">Active</span>
            <span className="text-muted-foreground">
              Inactive categories stay in admin but are hidden from the public
              service list.
            </span>
          </label>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button
          type="submit"
          variant="marketplace"
          size="touch"
          disabled={busy}
        >
          {busy ? "Saving..." : category ? "Save changes" : "Add category"}
        </Button>
      </form>
      {category && (
        <div className="space-y-3 border-t pt-5">
          <h4 className="font-semibold">Delete category</h4>
          <p className="text-sm text-muted-foreground">
            {childCount
              ? `This group has ${childCount} subcategories. Remove those first, or set this group inactive.`
              : "This permanently removes the category. Use Inactive if you may need it again."}
          </p>
          {childCount ? (
            <p className="text-sm font-medium text-muted-foreground">
              Deletion is unavailable while subcategories are linked.
            </p>
          ) : !confirming ? (
            <Button
              type="button"
              variant="destructive"
              onClick={() => setConfirming(true)}
            >
              <Trash2 aria-hidden="true" /> Delete category
            </Button>
          ) : (
            <div className="space-y-3 rounded-lg border border-destructive/30 p-4">
              <p className="text-sm font-semibold">
                Type {category.name} to confirm permanent deletion.
              </p>
              <input
                aria-label="Confirm category name"
                value={typedName}
                onChange={(event) => setTypedName(event.target.value)}
                disabled={busy}
                className={inputClass}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  disabled={busy || typedName !== category.name}
                  onClick={() => void remove()}
                >
                  {busy ? "Deleting..." : "Confirm deletion"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setConfirming(false);
                    setTypedName("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
