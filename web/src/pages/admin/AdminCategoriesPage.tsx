import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  LayoutGrid,
  Plus,
  RotateCw,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PortalShell } from "@/components/portals/PortalShell";
import { apiRequest, useSession } from "@/features/auth/session";
import { invalidatePublicCategories } from "@/features/shopper/public-catalogue-cache";
import { useSearchParams } from "react-router";
import { adminNavigation } from "./admin-navigation";
import { AdminServiceCategories } from "./AdminServiceCategories";

type Category = { id: number; name: string; _count: { products: number } };
const sorter = new Intl.Collator("en-KE", {
  sensitivity: "base",
  numeric: true,
});
const inputClass =
  "min-h-11 w-full rounded-lg border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-forest";

function readCategory(value: unknown): Category {
  const category = value as Category;
  if (
    !category ||
    !Number.isSafeInteger(category.id) ||
    category.id < 1 ||
    typeof category.name !== "string" ||
    !Number.isSafeInteger(category._count?.products) ||
    category._count.products < 0
  )
    throw new Error("The category list could not be read. Try again.");
  return category;
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "The category could not be saved. Try again.";
}

export default function AdminCategoriesPage() {
  const [params, setParams] = useSearchParams();
  const active = params.get("type") === "services" ? "services" : "products";
  return (
    <PortalShell
      section="Admin"
      title="Categories"
      subtitle="Organise the products and services people can discover on Chiro."
      nav={adminNavigation}
    >
      <Tabs
        value={active}
        onValueChange={(value) =>
          setParams(value === "services" ? { type: "services" } : {}, {
            replace: true,
          })
        }
      >
        <TabsList className="mb-4 h-11 w-full max-w-sm bg-market-paper p-1">
          <TabsTrigger value="products" className="min-h-9">
            Products
          </TabsTrigger>
          <TabsTrigger value="services" className="min-h-9">
            Services
          </TabsTrigger>
        </TabsList>
        <TabsContent value="products">
          <ProductCategoriesPanel />
        </TabsContent>
        <TabsContent value="services">
          <AdminServiceCategories />
        </TabsContent>
      </Tabs>
    </PortalShell>
  );
}

function ProductCategoriesPanel() {
  const session = useSession();
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{
    key: string;
    categories?: Category[];
    error?: string;
  }>();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const key = `${session?.user.id}:${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<unknown>("admin/categories", undefined, controller.signal)
      .then((value) => {
        if (!Array.isArray(value))
          throw new Error("The category list could not be read. Try again.");
        return value
          .map(readCategory)
          .sort((a, b) => sorter.compare(a.name, b.name));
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
  const selected = categories?.find((category) => category.id === selectedId);
  const visible = categories?.filter((category) =>
    category.name
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );
  function refresh() {
    setAttempt((value) => value + 1);
  }
  function saved(id: number, name: string, created: boolean) {
    invalidatePublicCategories();
    setAdding(false);
    setSelectedId(id);
    setNotice(`${name} ${created ? "added" : "saved"}.`);
    refresh();
  }

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
        <div>
          <h2 className="font-heading text-lg font-bold">Product categories</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Categories help shoppers browse and vendors list products. Changes
            appear in product filters after they are saved.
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
              setSelectedId(null);
              setNotice("");
            }}
          >
            <Plus aria-hidden="true" /> Add category
          </Button>
        </div>
      </div>
      {notice && (
        <p
          role="status"
          className="mx-4 mb-4 rounded-lg bg-secondary p-3 text-sm sm:mx-6"
        >
          {notice}
        </p>
      )}
      {!ready ? (
        <p role="status" className="border-t p-6 text-sm">
          Loading categories...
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
                  Category list
                </p>
                <span className="text-xs text-muted-foreground">
                  {categories.length} total
                </span>
              </div>
              <div className="relative px-3 pb-3 sm:px-4">
                <Search
                  aria-hidden="true"
                  className="absolute left-6 top-3 size-4 text-muted-foreground sm:left-7"
                />
                <input
                  aria-label="Search categories"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Find a category"
                  className={inputClass + " pl-10"}
                />
              </div>
              <div className="max-h-[min(34rem,65dvh)] space-y-2 overflow-y-auto overscroll-contain px-3 pb-4 sm:px-4">
                {visible?.length ? (
                  visible.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={selectedId === category.id}
                      onClick={() => {
                        setSelectedId(category.id);
                        setAdding(false);
                        setNotice("");
                      }}
                      className={
                        "flex min-h-16 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest " +
                        (selectedId === category.id
                          ? "bg-forest text-white shadow-sm"
                          : "bg-card text-foreground shadow-xs hover:bg-secondary/70")
                      }
                    >
                      <span
                        className={
                          "grid size-9 shrink-0 place-items-center rounded-lg " +
                          (selectedId === category.id
                            ? "bg-white/15"
                            : "bg-secondary text-forest")
                        }
                      >
                        <LayoutGrid aria-hidden="true" className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {category.name}
                        </span>
                        <span
                          className={
                            "block text-xs " +
                            (selectedId === category.id
                              ? "text-white/75"
                              : "text-muted-foreground")
                          }
                        >
                          {category._count.products}{" "}
                          {category._count.products === 1
                            ? "product"
                            : "products"}
                        </span>
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="rounded-xl bg-card p-5 text-sm text-muted-foreground">
                    {categories.length
                      ? "No categories match that search."
                      : "No categories yet. Add the first product category."}
                  </p>
                )}
              </div>
            </div>
            {adding ? (
              <CategoryEditor
                key="new"
                categories={categories}
                onBack={() => setAdding(false)}
                onSaved={(id, name) => saved(id, name, true)}
              />
            ) : selected ? (
              <CategoryEditor
                key={selected.id}
                category={selected}
                categories={categories}
                onBack={() => setSelectedId(null)}
                onSaved={(id, name) => saved(id, name, false)}
                onRemoved={() => {
                  invalidatePublicCategories();
                  setSelectedId(null);
                  setNotice(`${selected.name} deleted.`);
                  refresh();
                }}
              />
            ) : (
              <div className="hidden place-items-center p-8 text-center lg:grid">
                <div>
                  <LayoutGrid
                    aria-hidden="true"
                    className="mx-auto size-9 text-muted-foreground"
                  />
                  <p className="mt-3 font-semibold">Choose a category</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Edit its name or check whether it can be removed.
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

function CategoryEditor({
  category,
  categories,
  onBack,
  onSaved,
  onRemoved,
}: {
  category?: Category;
  categories: Category[];
  onBack: () => void;
  onSaved: (id: number, name: string) => void;
  onRemoved?: () => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [typedName, setTypedName] = useState("");
  const productCount = category?._count.products ?? 0;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const nextName = name.trim();
    if (!nextName) return setError("Enter a category name.");
    if (
      categories.some(
        (item) =>
          item.id !== category?.id &&
          item.name.toLocaleLowerCase() === nextName.toLocaleLowerCase(),
      )
    )
      return setError("A category with this name already exists.");
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest<{ id: number; name: string }>(
        category ? `admin/categories/${category.id}` : "admin/categories",
        { name: nextName },
        undefined,
        category ? "PATCH" : undefined,
      );
      if (!Number.isSafeInteger(result?.id) || typeof result.name !== "string")
        throw new Error("The change could not be confirmed. Refresh the list.");
      onSaved(result.id, result.name);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!category || productCount || typedName !== category.name || busy)
      return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(
        `admin/categories/${category.id}`,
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
          {category ? "Product category" : "New product category"}
        </p>
        <h3 className="mt-1 font-heading text-xl font-bold">
          {category ? category.name : "Add a category"}
        </h3>
      </div>
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <label className="block space-y-2 text-sm font-medium">
          <span>Category name</span>
          <input
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
            required
            maxLength={60}
            disabled={busy}
            className={inputClass}
            placeholder="e.g. Groceries & Produce"
          />
        </label>
        <p className="text-sm text-muted-foreground">
          {category
            ? "Renaming this category updates how its products are grouped."
            : "New categories are available to vendors and shoppers as soon as they are saved."}
        </p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button
          type="submit"
          variant="marketplace"
          size="touch"
          disabled={busy || (category && name.trim() === category.name)}
        >
          {busy ? "Saving..." : category ? "Save changes" : "Add category"}
        </Button>
      </form>
      {category && (
        <div className="space-y-3 border-t pt-5">
          <h4 className="font-semibold">Delete category</h4>
          <p className="text-sm text-muted-foreground">
            {productCount > 0
              ? `${productCount} ${productCount === 1 ? "product is" : "products are"} linked to this category. Move those products before deleting it.`
              : "This category has no products. Deleting it removes it from vendor forms and shopper filters."}
          </p>
          {productCount > 0 ? (
            <p className="text-sm font-medium text-muted-foreground">
              Deletion is unavailable while products are linked.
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
                This permanently removes {category.name}.
              </p>
              <label className="block space-y-2 text-sm">
                <span>Type {category.name} to confirm</span>
                <input
                  value={typedName}
                  onChange={(event) => setTypedName(event.target.value)}
                  disabled={busy}
                  className={inputClass}
                />
              </label>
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
        </div>
      )}
    </div>
  );
}
