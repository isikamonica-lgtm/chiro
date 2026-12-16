import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ImagePlus, Package, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PortalShell } from "@/components/portals/PortalShell";
import { apiRequest, useSession } from "@/features/auth/session";
import { invalidatePublicProducts } from "@/features/shopper/public-catalogue-cache";

type Category = { id: number; name: string };
type Product = {
  id: number;
  name: string;
  description: string | null;
  categoryId: number;
  category: Category;
  price: string;
  unit: string;
  stock: number;
  imageUrl: string | null;
  isVisible: boolean;
};
type Page = { items: Product[]; total: number; page: number; limit: number };
type Form = {
  name: string;
  description: string;
  categoryId: string;
  price: string;
  unit: string;
  stock: string;
  isVisible: boolean;
};

const pageSize = 20;
const blank: Form = {
  name: "",
  description: "",
  categoryId: "",
  price: "",
  unit: "item",
  stock: "0",
  isVisible: true,
};
const field =
  "min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-forest";
const navigation = [
  { to: "/vendor", label: "Overview", end: true },
  { to: "/vendor/products", label: "Products" },
  { to: "/vendor/media", label: "Photos & media" },
  { to: "/vendor/insights", label: "Insights" },
];
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "The request failed. Try again.";
const formFor = (product: Product): Form => ({
  name: product.name,
  description: product.description ?? "",
  categoryId: String(product.categoryId),
  price: String(product.price),
  unit: product.unit,
  stock: String(product.stock),
  isVisible: product.isVisible,
});

export default function VendorProductsPage() {
  const session = useSession();
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{
    key: string;
    products?: Page;
    categories?: Category[];
    error?: string;
  }>();
  const [selectedId, setSelectedId] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const key = `${session?.user.id}:${page}:${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      apiRequest<Page>(
        `vendor/products?page=${page}&limit=${pageSize}`,
        undefined,
        controller.signal,
      ),
      apiRequest<Category[]>("categories", undefined, controller.signal),
    ])
      .then(([products, categories]) => {
        if (!Array.isArray(products?.items) || !Array.isArray(categories))
          throw new Error("Your catalogue could not be read. Try again.");
        if (!controller.signal.aborted)
          setLoaded({ key, products, categories });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoaded({ key, error: errorText(error) });
      });
    return () => controller.abort();
  }, [key, page]);

  const ready = loaded?.key === key;
  const products = ready ? loaded.products : undefined;
  const categories = ready ? loaded.categories : undefined;
  const selected = products?.items.find((item) => item.id === selectedId);
  const visible = useMemo(
    () =>
      products?.items.filter((item) =>
        item.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
      ) ?? [],
    [products, search],
  );

  function open(product?: Product) {
    setSelectedId(product?.id ?? "new");
    setForm(product ? formFor(product) : blank);
    setActionError("");
    setNotice("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !categories?.length) return;
    setActionError("");
    setNotice("");
    if (typeof selectedId === "number" && !selected) {
      setActionError("This product is no longer on this page. Open it again before saving.");
      return;
    }
    const price = form.price.trim();
    const stock = Number(form.stock);
    const categoryId = Number(form.categoryId);
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(price) || Number(price) <= 0) {
      setActionError("Enter a price greater than zero with up to two decimals.");
      return;
    }
    if (!Number.isSafeInteger(stock) || stock < 0 || stock > 1_000_000) {
      setActionError("Stock must be a whole number from 0 to 1,000,000.");
      return;
    }
    if (!categories.some((item) => item.id === categoryId)) {
      setActionError("Choose a product category.");
      return;
    }
    setSaving(true);
    try {
      const body = {
        name: form.name.trim(),
        description: form.description.trim(),
        categoryId,
        price,
        unit: form.unit.trim(),
        stock,
        ...(selected ? { isVisible: form.isVisible } : {}),
      };
      await apiRequest(
        selected ? `vendor/products/${selected.id}` : "vendor/products",
        body,
        undefined,
        selected ? "PATCH" : undefined,
      );
      invalidatePublicProducts();
      setSelectedId(null);
      setNotice(selected ? "Product updated." : "Product added. Add photos in Photos & media.");
      if (!selected) setPage(1);
      setAttempt((value) => value + 1);
    } catch (error) {
      setActionError(errorText(error));
    } finally {
      setSaving(false);
    }
  }

  async function hide(product: Product) {
    if (saving || !window.confirm(`Hide ${product.name} from shoppers?`)) return;
    setSaving(true);
    setActionError("");
    setNotice("");
    try {
      await apiRequest(`vendor/products/${product.id}`, undefined, undefined, "DELETE");
      invalidatePublicProducts();
      setSelectedId(null);
      setNotice("Product hidden from shoppers. You can publish it again from Edit.");
      setAttempt((value) => value + 1);
    } catch (error) {
      setActionError(errorText(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <PortalShell
      section="Vendor"
      title="Products"
      subtitle="List and manage the goods your neighbourhood can buy."
      nav={navigation}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 sm:p-5">
          <div>
            <h1 className="font-heading text-xl font-bold">Your product catalogue</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Set a category, price, unit and stock for each product.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setAttempt((value) => value + 1)} aria-label="Refresh products">
              <RefreshCw className="size-4" /> Refresh
            </Button>
            <Button onClick={() => open()} disabled={!categories?.length}>
              <Plus className="size-4" /> Add product
            </Button>
          </div>
        </div>

        {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-forest">{notice}</p>}
        {actionError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{actionError}</p>}
        {!ready ? (
          <p role="status">Loading your products...</p>
        ) : loaded.error ? (
          <div className="rounded-xl border bg-card p-5">
            <p role="alert">{loaded.error}</p>
            <Button className="mt-3" variant="outline" onClick={() => setAttempt((value) => value + 1)}>Try again</Button>
          </div>
        ) : (
          <>
            {!categories?.length && (
              <p className="rounded-xl border bg-card p-5 text-sm">
                No product categories are available yet. An admin must add one before you can list goods.
              </p>
            )}
            {selectedId !== null && (
              <form onSubmit={save} className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-heading text-lg font-bold">{selected ? `Edit ${selected.name}` : "Add a product"}</h2>
                  <Button type="button" variant="ghost" onClick={() => setSelectedId(null)} disabled={saving}>Close</Button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1 text-sm font-medium">Product name
                    <input className={field} required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </label>
                  <label className="space-y-1 text-sm font-medium">Category
                    <select className={field} required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                      <option value="">Choose category</option>
                      {categories?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1 text-sm font-medium">Price (KSh)
                    <input className={field} required inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="e.g. 150.00" />
                  </label>
                  <label className="space-y-1 text-sm font-medium">Price per
                    <input className={field} required maxLength={30} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="item, kg, bag..." />
                  </label>
                  <label className="space-y-1 text-sm font-medium">Available stock
                    <input className={field} required type="number" min="0" max="1000000" step="1" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
                  </label>
                  {selected && <label className="flex items-center gap-3 self-end pb-3 text-sm font-medium">
                    <input type="checkbox" checked={form.isVisible} onChange={(e) => setForm({ ...form, isVisible: e.target.checked })} /> Published to shoppers
                  </label>}
                </div>
                <label className="block space-y-1 text-sm font-medium">Description
                  <textarea className={`${field} min-h-28 py-3`} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe what shoppers will receive." />
                </label>
                <p className="text-xs text-muted-foreground">After saving, add product photos or videos in Photos & media. Stock of zero keeps an item out of the shopper catalogue.</p>
                <Button type="submit" disabled={saving || !categories?.length}>{saving ? "Saving..." : selected ? "Save changes" : "Add product"}</Button>
              </form>
            )}

            <div className="rounded-xl border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg font-bold">Products ({products?.total ?? 0})</h2>
                  <p className="text-xs text-muted-foreground">Hidden and out of stock items remain here for editing.</p>
                </div>
                <input className={`${field} sm:w-64`} aria-label="Search products on this page" placeholder="Search this page" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              {!products?.items.length ? (
                <div className="py-12 text-center">
                  <Package className="mx-auto size-9 text-muted-foreground" />
                  <p className="mt-3 font-semibold">No products listed yet</p>
                  <p className="mt-1 text-sm text-muted-foreground">Add your first product to start building your catalogue.</p>
                </div>
              ) : !visible.length ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No products match this page search.</p>
              ) : (
                <div className="mt-4 divide-y">
                  {visible.map((product) => (
                    <article key={product.id} className="flex flex-wrap items-center gap-3 py-4 first:pt-0">
                      <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary">
                        {product.imageUrl ? <img src={product.imageUrl} alt="" className="size-full object-cover" /> : <ImagePlus className="size-6 text-muted-foreground" />}
                      </div>
                      <div className="min-w-40 flex-1">
                        <p className="font-semibold">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.category?.name ?? "Uncategorised"} · KSh {Number(product.price).toLocaleString("en-KE")} / {product.unit}</p>
                        <p className="mt-1 text-xs">{!product.isVisible ? "Hidden" : product.stock === 0 ? "Out of stock" : "Published"} · {product.stock} in stock</p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => open(product)}>Edit</Button>
                        {product.isVisible && <Button variant="ghost" size="sm" disabled={saving} onClick={() => hide(product)}>Hide</Button>}
                      </div>
                    </article>
                  ))}
                </div>
              )}
              {(products?.total ?? 0) > pageSize && (
                <div className="flex items-center justify-between gap-3 border-t pt-4">
                  <Button variant="outline" disabled={page === 1} onClick={() => { setSelectedId(null); setPage(page - 1); }}>Previous</Button>
                  <span className="text-sm">Page {page} of {Math.ceil((products?.total ?? 0) / pageSize)}</span>
                  <Button variant="outline" disabled={page * pageSize >= (products?.total ?? 0)} onClick={() => { setSelectedId(null); setPage(page + 1); }}>Next</Button>
                </div>
              )}
            </div>
            <Link to="/vendor/media" className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:underline">
              <ImagePlus className="size-4" /> Add product photos and videos
            </Link>
          </>
        )}
      </div>
    </PortalShell>
  );
}
