import { useRef } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { ArrowLeft, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/shared/ProductCard";
import { StoreIntroduction } from "@/components/shared/StoreIntroduction";
import { CatalogueLayout } from "@/components/shared/CatalogueLayout";
import {
  categories,
  filterCatalogue,
  filterParams,
  priceBounds,
  readCatalogueFilters,
  sorts,
} from "@/features/shopper/catalogue";
import { sampleProducts } from "@/features/shopper/products";
import {
  findStore,
  storePath,
  type SampleStoreProfile,
} from "@/features/shopper/stores";
import { CatalogueFilters, type CatalogueChoice } from "./CatalogueFilters";
import { CataloguePagination } from "./CataloguePagination";

export default function PublicStorePage() {
  const { vendorId } = useParams();
  const store = findStore(vendorId);
  if (!store)
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 text-center sm:px-6">
        <Store
          aria-hidden="true"
          className="mx-auto mb-4 size-12 text-primary"
        />
        <h1 className="font-heading text-3xl font-bold">Store not found</h1>
        <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
          This store is not available in the current catalogue. Browse products
          to find another local business.
        </p>
        <Button asChild size="touch" className="mt-5">
          <Link to="/products">Browse products</Link>
        </Button>
      </section>
    );
  return <StoreCatalogue key={store.id} store={store} />;
}

function StoreCatalogue({ store }: { store: SampleStoreProfile }) {
  const [params, setParams] = useSearchParams();
  const heading = useRef<HTMLHeadingElement>(null);
  const source = sampleProducts.filter(
    (product) => product.vendorId === store.id,
  );
  const categoryOptions = categories.filter((category) =>
    source.some((product) => product.category === category.value),
  );
  const filters = readCatalogueFilters(params);
  const products = filterCatalogue(filters, source);
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(products.length / pageSize));
  const requestedPage = Number(params.get("page"));
  const page = Number.isSafeInteger(requestedPage)
    ? Math.max(1, Math.min(totalPages, requestedPage))
    : 1;
  const start = (page - 1) * pageSize;
  const hasFilters = filterParams.some((key) => params.has(key));
  function update(next: URLSearchParams, replace = false) {
    next.delete("page");
    setParams(next, { replace, preventScrollReset: true });
  }
  function toggle(key: CatalogueChoice, value: string) {
    const next = new URLSearchParams(params);
    if (next.has(key, value)) next.delete(key, value);
    else next.append(key, value);
    if (key === "category") next.delete("subcategory");
    update(next);
  }
  function price([min, max]: number[]) {
    const next = new URLSearchParams(params);
    if (min === priceBounds[0]) next.delete("minPrice");
    else next.set("minPrice", String(min));
    if (max === priceBounds[1]) next.delete("maxPrice");
    else next.set("maxPrice", String(max));
    update(next, true);
  }
  function sort(value: string) {
    const next = new URLSearchParams(params);
    if (value === "relevance") next.delete("sort");
    else next.set("sort", value);
    update(next);
  }
  function clear() {
    const next = new URLSearchParams(params);
    filterParams.forEach((key) => next.delete(key));
    update(next);
  }
  function reset() {
    setParams({});
  }
  return (
    <CatalogueLayout
      hero={
        <section className="bg-secondary/30">
          <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
            <Button
              asChild
              variant="ghost"
              size="touch"
              className="h-auto min-h-11 max-w-full text-left whitespace-normal"
            >
              <Link to="/products">
                <ArrowLeft aria-hidden="true" /> Browse all products
              </Link>
            </Button>
            <p className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
              Sample store preview. The business, owner profile, opening hours
              and inventory below are demonstration data.
            </p>
            <StoreIntroduction profile={store} headingLevel={1} />
          </div>
        </section>
      }
      filters={
        <CatalogueFilters
          filters={filters}
          categoryOptions={categoryOptions}
          onToggle={toggle}
          onPriceChange={price}
        />
      }
      filterLabel="Store product filters"
      headingId="store-products-heading"
      headingRef={heading}
      title={
        filters.query
          ? `Results for “${filters.query}” in ${store.vendor}`
          : `Shop ${store.vendor}`
      }
      resultSummary={
        <>
          {products.length
            ? `Showing ${start + 1}–${Math.min(start + pageSize, products.length)} of ${products.length} sample products`
            : "No matching products"}
          <p className="mt-1 text-xs">
            Only this store's available products are shown. Delivery
            availability and charges are confirmed at checkout.
          </p>
        </>
      }
      sort={filters.sort}
      sortOptions={sorts}
      onSort={sort}
      hasFilters={hasFilters}
      onClear={clear}
      pagination={
        totalPages > 1 && (
          <CataloguePagination
            label="Store product pages"
            currentPage={page}
            totalPages={totalPages}
            params={params}
            onPageChange={() => {
              heading.current?.focus({ preventScroll: true });
              heading.current?.scrollIntoView({ block: "start" });
            }}
          />
        )
      }
    >
      {products.length ? (
        <ul
          aria-label={`${store.vendor} products`}
          className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4"
        >
          {products.slice(start, start + pageSize).map((product) => (
            <li key={product.id} className="min-w-0">
              <ProductCard
                product={product}
                catalogueSearch={params.toString()}
                catalogueBase={storePath(store.id)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-3 rounded-xl border bg-card p-5">
          <h3 className="font-heading text-lg font-bold">
            {source.length
              ? "No products match this search"
              : "No products listed yet"}
          </h3>
          <p className="text-sm text-muted-foreground">
            {source.length
              ? "Try another search or remove filters to see what this store has available."
              : "Check back for this store's catalogue, or keep browsing the neighbourhood."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="touch" onClick={reset}>
              Show all store products
            </Button>
            <Button
              asChild
              variant="ghost"
              size="touch"
              className="h-auto min-h-11 max-w-full text-left whitespace-normal"
            >
              <Link to="/products">Browse other stores' products</Link>
            </Button>
          </div>
        </div>
      )}
    </CatalogueLayout>
  );
}
