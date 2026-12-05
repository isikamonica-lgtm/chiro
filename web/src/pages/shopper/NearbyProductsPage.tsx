import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/shared/ProductCard";
import {
  CatalogueHero,
  CatalogueLayout,
} from "@/components/shared/CatalogueLayout";
import { RoutePending } from "@/components/shared/AppExperience";
import { apiRequest } from "@/features/auth/session";
import type { BrowsingArea } from "@/features/shopper/browsing-area";
import {
  categoryKey,
  loadLiveProducts,
  type LiveCategory,
  type LiveProduct,
} from "@/features/shopper/live-products";
import { FilterChoices, PriceRangeFilter } from "./CatalogueFilters";
import { CataloguePagination } from "./CataloguePagination";

const sortOptions = [
  { value: "relevance", label: "Nearby first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

export function NearbyProductsPage({ area }: { area: BrowsingArea }) {
  const [params, setParams] = useSearchParams();
  const heading = useRef<HTMLHeadingElement>(null);
  const [attempt, setAttempt] = useState(0);
  const mapped = area.latitude !== null && area.longitude !== null;
  const scope = mapped && params.get("scope") !== "all" ? "nearby" : "all";
  const query = params.get("q")?.trim() ?? "";
  const key = JSON.stringify([area.id, scope, query, attempt]);
  const [loaded, setLoaded] = useState<{
    key: string;
    products: LiveProduct[];
    categories: LiveCategory[];
    error: string;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      loadLiveProducts(area.id, scope, query, controller.signal),
      apiRequest<LiveCategory[]>("categories", undefined, controller.signal),
    ])
      .then(([products, categories]) => {
        if (
          !Array.isArray(categories) ||
          categories.some(
            (category) =>
              !Number.isSafeInteger(category.id) ||
              typeof category.name !== "string",
          )
        )
          throw new Error("Product categories could not be read.");
        if (!controller.signal.aborted)
          setLoaded({ key, products, categories, error: "" });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoaded({
            key,
            products: [],
            categories: [],
            error:
              error instanceof Error
                ? error.message
                : "The live catalogue could not load.",
          });
      });
    return () => controller.abort();
  }, [key, area.id, scope, query]);
  const ready = loaded?.key === key;
  const source = ready ? loaded.products : [];
  const options = ready
    ? loaded.categories.map((category) => ({
        value: categoryKey(category.name, category.id),
        label: category.name,
      }))
    : [];
  const chosen = params.getAll("category");
  const number = (key: string, fallback: number) => {
    const raw = params.get(key);
    const value = raw?.trim() ? Number(raw) : fallback;
    return Number.isFinite(value) && value >= 0
      ? Math.min(value, Number.MAX_SAFE_INTEGER / 100)
      : fallback;
  };
  const upper = Math.max(
    1,
    ...source.map((product) => product.price),
    number("maxPrice", 0),
    number("minPrice", 0),
  );
  const min = number("minPrice", 0),
    max = number("maxPrice", upper);
  const price: [number, number] = [Math.min(min, max), Math.max(min, max)];
  const sort = sortOptions.some((option) => option.value === params.get("sort"))
    ? params.get("sort")!
    : "relevance";
  const products = source.filter(
    (product) =>
      product.inStock &&
      (!chosen.length || chosen.includes(product.category)) &&
      product.price >= price[0] &&
      product.price <= price[1],
  );
  products.sort((a, b) =>
    sort === "price-asc"
      ? a.price - b.price
      : sort === "price-desc"
        ? b.price - a.price
        : (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
  );
  const totalPages = Math.max(1, Math.ceil(products.length / 12));
  const requested = Number(params.get("page"));
  const page = Number.isSafeInteger(requested)
    ? Math.max(1, Math.min(totalPages, requested))
    : 1;
  const start = (page - 1) * 12;
  const hasFilters = [
    "category",
    "minPrice",
    "maxPrice",
    "rating",
    "promotion",
    "subcategory",
  ].some((key) => params.has(key));
  const unavailableFilters = ["rating", "promotion", "subcategory"].some(
    (key) => params.has(key),
  );
  const measured =
    mapped &&
    !(
      ready &&
      source.length > 0 &&
      source.every((product) => product.distanceKm === null)
    );
  function update(next: URLSearchParams, replace = false) {
    next.delete("page");
    setParams(next, { replace, preventScrollReset: true });
  }
  function clear() {
    const next = new URLSearchParams(params);
    [
      "category",
      "minPrice",
      "maxPrice",
      "rating",
      "promotion",
      "subcategory",
    ].forEach((key) => next.delete(key));
    update(next);
  }
  const filters = (
    <div className="space-y-5">
      <FilterChoices
        legend="Categories"
        defaultOpen
        options={options}
        selected={chosen}
        onToggle={(value) => {
          const next = new URLSearchParams(params);
          if (next.has("category", value)) next.delete("category", value);
          else next.append("category", value);
          update(next);
        }}
      />
      <PriceRangeFilter
        bounds={[0, upper]}
        price={price}
        onPriceChange={([low, high]) => {
          const next = new URLSearchParams(params);
          if (low === 0) next.delete("minPrice");
          else next.set("minPrice", String(low));
          if (high === upper) next.delete("maxPrice");
          else next.set("maxPrice", String(high));
          update(next, true);
        }}
      />
      <p className="text-xs leading-relaxed text-muted-foreground">
        These are live products. Ratings, promotions and subcategory details are
        not supplied by this catalogue yet.
      </p>
    </div>
  );
  return (
    <CatalogueLayout
      hero={
        <>
          <CatalogueHero title="Shop" image="/shop-hero.webp" />
          <div className="border-b bg-card">
            <div className="mx-auto max-w-7xl space-y-3 px-4 py-4 sm:px-6">
              <h2 className="font-heading text-lg font-bold">
                Browsing near {area.path.join(" · ")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {measured
                  ? "Nearby is within about 3 km in a straight line from this neighbourhood centre. Widening includes farther shops, with the closest shown first by default."
                  : "Distances are unavailable for this area. These results are not distance-filtered. Choose a mapped neighbourhood to use nearby discovery."}
              </p>
              <div
                role="group"
                aria-label="Search coverage"
                className="flex flex-wrap gap-2"
              >
                <Button
                  size="touch"
                  variant={scope === "nearby" ? "default" : "outline"}
                  aria-pressed={scope === "nearby"}
                  disabled={!mapped}
                  onClick={() => {
                    const next = new URLSearchParams(params);
                    next.set("scope", "nearby");
                    update(next);
                  }}
                >
                  Nearby · about 3 km
                </Button>
                <Button
                  size="touch"
                  variant={scope === "all" ? "default" : "outline"}
                  aria-pressed={scope === "all"}
                  onClick={() => {
                    const next = new URLSearchParams(params);
                    next.set("scope", "all");
                    update(next);
                  }}
                >
                  Expand search
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Live catalogue. Purchasing is not connected here yet; saved
                items remain in this browser.
              </p>
            </div>
          </div>
        </>
      }
      filters={filters}
      filterLabel="Live product filters"
      headingId="nearby-results-heading"
      headingRef={heading}
      title={
        query
          ? `Results for “${query}”`
          : scope === "nearby"
            ? "Products nearby"
            : "Expanded search results"
      }
      resultSummary={
        ready && !loaded.error
          ? `${products.length} available ${products.length === 1 ? "product" : "products"}`
          : "Loading live products"
      }
      sort={sort}
      sortOptions={sortOptions}
      onSort={(value) => {
        const next = new URLSearchParams(params);
        if (value === "relevance") next.delete("sort");
        else next.set("sort", value);
        update(next);
      }}
      hasFilters={hasFilters}
      onClear={clear}
      pagination={
        totalPages > 1 && (
          <CataloguePagination
            label="Nearby product pages"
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
      {!ready ? (
        <RoutePending />
      ) : loaded.error ? (
        <div role="alert" className="space-y-3 rounded-xl border bg-card p-5">
          <h3 className="font-heading text-lg font-bold">
            Live products could not be loaded
          </h3>
          <p className="text-sm text-muted-foreground">{loaded.error}</p>
          <p className="text-xs text-muted-foreground">
            Your area is still selected. Retry or choose another area from the
            header; demo products have not been substituted.
          </p>
          <Button
            variant="outline"
            size="touch"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </Button>
        </div>
      ) : (
        <>
          {unavailableFilters && (
            <div className="mb-4 rounded-lg bg-secondary p-3 text-sm">
              Some saved filters are unavailable for live records. Only category
              and price filters are applied.
              <Button variant="ghost" onClick={clear}>
                Clear filters
              </Button>
            </div>
          )}
          {products.length ? (
            <ul
              aria-label="Live products"
              className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4"
            >
              {products.slice(start, start + 12).map((product) => (
                <li key={product.id} className="min-w-0">
                  <ProductCard
                    product={product}
                    catalogueSearch={params.toString()}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-3 rounded-xl border bg-card p-5">
              <h3 className="font-heading text-lg font-bold">
                No available products match this search
              </h3>
              <p className="text-sm text-muted-foreground">
                {scope === "nearby"
                  ? "Try expanding beyond 3 km, changing your area or removing filters."
                  : "Try another search or change your browsing area."}
              </p>
              <div className="flex flex-wrap gap-2">
                {scope === "nearby" && (
                  <Button
                    size="touch"
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.set("scope", "all");
                      update(next);
                    }}
                  >
                    Expand beyond nearby
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="touch"
                  onClick={() => setParams({ scope })}
                >
                  Clear search and filters
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </CatalogueLayout>
  );
}
