import { browseCategories } from "@/features/browse/categories";
import { sampleProducts, type SampleProduct } from "./products";
import { getProductSizes, getQuantityLimit } from "./purchase";

export const categories = browseCategories["/products"].map(
  ({ slug, label }) => ({ value: slug, label }),
);

export const ratings = [
  { value: "5", label: "5 stars" },
  { value: "4", label: "4 to under 5 stars" },
  { value: "3", label: "3 to under 4 stars" },
  { value: "2", label: "2 to under 3 stars" },
  { value: "1", label: "1 to under 2 stars" },
];

export const promotions = [
  { value: "new", label: "New" },
  { value: "best-seller", label: "Best seller" },
  { value: "on-sale", label: "On sale" },
];

export const sorts = [
  { value: "relevance", label: "Relevance" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Highest rated" },
  { value: "newest", label: "Newest first" },
] as const;

export const priceBounds: [number, number] = [
  0,
  Math.ceil(Math.max(...sampleProducts.map(({ price }) => price))),
];
export const filterParams = [
  "category",
  "subcategory",
  "rating",
  "promotion",
  "minPrice",
  "maxPrice",
];

function readSelections(
  params: URLSearchParams,
  key: string,
  options: readonly { value: string }[],
) {
  return params
    .getAll(key)
    .filter((value) => options.some((option) => option.value === value));
}

function readPrice(value: string | null, fallback: number) {
  const amount = value?.trim() ? Number(value) : fallback;
  return Number.isFinite(amount)
    ? Math.min(priceBounds[1], Math.max(priceBounds[0], Math.round(amount)))
    : fallback;
}

export function readCatalogueFilters(params: URLSearchParams) {
  const min = readPrice(params.get("minPrice"), priceBounds[0]);
  const max = readPrice(params.get("maxPrice"), priceBounds[1]);
  return {
    query: params.get("q")?.trim() ?? "",
    categories: readSelections(params, "category", categories),
    subcategory: params.get("subcategory"),
    ratings: readSelections(params, "rating", ratings),
    promotions: readSelections(params, "promotion", promotions),
    price: [Math.min(min, max), Math.max(min, max)] as [number, number],
    sort:
      sorts.find(({ value }) => value === params.get("sort"))?.value ??
      "relevance",
  };
}

function relevance(product: SampleProduct, query: string) {
  if (!query) return 1;
  const name = product.name.toLowerCase();
  if (name === query) return 4;
  if (name.startsWith(query)) return 3;
  if (name.includes(query)) return 2;
  return `${product.name} ${product.vendor} ${product.locality}`
    .toLowerCase()
    .includes(query)
    ? 1
    : 0;
}

function matchesPromotion(product: SampleProduct, promotion: string) {
  switch (promotion) {
    case "new":
      return product.isNew === true;
    case "best-seller":
      return product.isBestSeller === true;
    case "on-sale":
      return (
        product.previousPrice !== undefined &&
        product.previousPrice > product.price
      );
    default:
      return false;
  }
}

export function filterCatalogue(
  filters: ReturnType<typeof readCatalogueFilters>,
  source: readonly SampleProduct[] = sampleProducts,
) {
  const query = filters.query.toLowerCase();
  const [minPrice, maxPrice] = filters.price;
  const results = source
    .map((product) => ({ product, relevance: relevance(product, query) }))
    .filter(
      ({ product, relevance }) =>
        product.inStock &&
        (getProductSizes(product)?.some(
          (size) =>
            getQuantityLimit(size.availableQuantity, size.maxPerOrder) > 0,
        ) ??
          getQuantityLimit(product.availableQuantity, product.maxPerOrder) >
            0) &&
        relevance > 0 &&
        (!filters.categories.length ||
          filters.categories.includes(product.category)) &&
        (!filters.subcategory || product.subcategory === filters.subcategory) &&
        (!filters.ratings.length ||
          (product.rating &&
            filters.ratings.includes(
              String(Math.floor(product.rating.score)),
            ))) &&
        (!filters.promotions.length ||
          filters.promotions.some((promotion) =>
            matchesPromotion(product, promotion),
          )) &&
        product.price >= minPrice &&
        product.price <= maxPrice,
    );

  results.sort((a, b) => {
    switch (filters.sort) {
      case "price-asc":
        return a.product.price - b.product.price;
      case "price-desc":
        return b.product.price - a.product.price;
      case "rating":
        return (b.product.rating?.score ?? 0) - (a.product.rating?.score ?? 0);
      case "newest":
        return (
          (Date.parse(b.product.addedAt ?? "") || 0) -
          (Date.parse(a.product.addedAt ?? "") || 0)
        );
      default:
        return b.relevance - a.relevance;
    }
  });
  return results.map(({ product }) => product);
}
