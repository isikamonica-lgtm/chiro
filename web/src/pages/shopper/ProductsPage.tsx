import { useRef } from "react";
import { Link, useSearchParams } from "react-router";
import { ProductCard } from "@/components/shared/ProductCard";
import { Button } from "@/components/ui/button";
import { browseCategories } from "@/features/browse/categories";
import {
  filterCatalogue,
  filterParams,
  priceBounds,
  readCatalogueFilters,
  sorts,
} from "@/features/shopper/catalogue";
import { CatalogueFilters, type CatalogueChoice } from "./CatalogueFilters";
import { CataloguePagination } from "./CataloguePagination";
import {
  CatalogueHero,
  CatalogueLayout,
} from "@/components/shared/CatalogueLayout";
import { useBrowsingArea } from "@/features/shopper/browsing-area";
import { NearbyProductsPage } from "./NearbyProductsPage";

const pageSize = 12;

export function ProductsPage() {
  const area = useBrowsingArea();
  return area ? (
    <NearbyProductsPage key={area.id} area={area} />
  ) : (
    <SampleProductsPage />
  );
}

function SampleProductsPage() {
  const [params, setParams] = useSearchParams();
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const filters = readCatalogueFilters(params);
  const products = filterCatalogue(filters);
  const totalPages = Math.max(1, Math.ceil(products.length / pageSize));
  const requestedPage = Number(params.get("page"));
  const currentPage = Number.isSafeInteger(requestedPage)
    ? Math.min(totalPages, Math.max(1, requestedPage))
    : 1;
  const firstIndex = (currentPage - 1) * pageSize;
  const pageProducts = products.slice(firstIndex, firstIndex + pageSize);
  const hasFilters = filterParams.some((param) => params.has(param));
  const category =
    filters.categories.length === 1
      ? browseCategories["/products"].find(
          ({ slug }) => slug === filters.categories[0],
        )
      : undefined;
  const subcategory = category?.subcategories.find(
    ({ slug }) => slug === filters.subcategory,
  );
  const title = filters.query
    ? `Results for “${filters.query}”`
    : (subcategory?.label ?? category?.label ?? "All products");

  function updateResults(next: URLSearchParams, replace = false) {
    next.delete("page");
    setParams(next, { replace, preventScrollReset: true });
  }

  function toggleFilter(key: CatalogueChoice, value: string) {
    const next = new URLSearchParams(params);
    if (next.has(key, value)) next.delete(key, value);
    else next.append(key, value);
    if (key === "category") next.delete("subcategory");
    updateResults(next);
  }

  function changePrice([min, max]: number[]) {
    const next = new URLSearchParams(params);
    if (min === priceBounds[0]) next.delete("minPrice");
    else next.set("minPrice", String(min));
    if (max === priceBounds[1]) next.delete("maxPrice");
    else next.set("maxPrice", String(max));
    updateResults(next, true);
  }

  function changeSort(value: string) {
    const next = new URLSearchParams(params);
    if (value === "relevance") next.delete("sort");
    else next.set("sort", value);
    updateResults(next);
  }

  function clearFilters() {
    const next = new URLSearchParams(params);
    filterParams.forEach((param) => next.delete(param));
    updateResults(next);
  }

  function returnToResults() {
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: "start" });
  }

  return (
    <CatalogueLayout
      hero={<CatalogueHero title="Shop" image="/shop-hero.webp" />}
      filters={
        <CatalogueFilters
          filters={filters}
          onToggle={toggleFilter}
          onPriceChange={changePrice}
        />
      }
      filterLabel="Product filters"
      headingId="shop-results-heading"
      headingRef={resultsHeading}
      title={title}
      resultSummary={
        <>
          <p>
            Choose your browsing area in the header to load live nearby
            products. The catalogue below is a sample preview.
          </p>
          {totalPages > 1
            ? `Showing ${firstIndex + 1}–${firstIndex + pageProducts.length} of ${products.length} sample products`
            : `${products.length} sample ${products.length === 1 ? "product" : "products"}`}
        </>
      }
      sort={filters.sort}
      sortOptions={sorts}
      onSort={changeSort}
      hasFilters={hasFilters}
      onClear={clearFilters}
      pagination={
        totalPages > 1 && (
          <CataloguePagination
            currentPage={currentPage}
            totalPages={totalPages}
            params={params}
            onPageChange={returnToResults}
          />
        )
      }
    >
      {products.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {pageProducts.map((product) => (
            <li key={product.id}>
              <ProductCard
                product={product}
                catalogueSearch={params.toString()}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border bg-card p-5">
          <p className="text-muted-foreground">
            No sample products match your search or filters.
          </p>
          <Button asChild variant="outline" size="touch" className="mt-3">
            <Link to="/products">Browse all products</Link>
          </Button>
        </div>
      )}
    </CatalogueLayout>
  );
}
