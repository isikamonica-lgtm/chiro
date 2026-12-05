import { apiRequest } from "@/features/auth/session";
import type { SampleProduct } from "./products";
import { browseCategories } from "@/features/browse/categories";

export type LiveProduct = SampleProduct & {
  source: "live";
  apiId: number;
  apiCategoryId: number;
  categoryName: string;
  distanceKm: number | null;
  nearby: boolean | null;
};
export type LiveCategory = { id: number; name: string };
const cacheKey = "chiro.public-product-snapshots.v1";
const cache = new Map<string, LiveProduct>();
let restored = false;
export const categoryKey = (name: string, id: number) =>
  browseCategories["/products"].find(
    (category) => category.label.toLowerCase() === name.toLowerCase(),
  )?.slug ?? `api-${id}`;

function adapt(value: unknown): LiveProduct {
  const row = value as {
    id: number;
    name: string;
    description: string | null;
    price: string | number;
    unit: string;
    stock: number;
    imageUrl: string | null;
    category: LiveCategory;
    vendor: {
      id: number;
      businessName: string;
      location: { id: number; name: string };
    };
    distanceKm: number | null;
    nearby: boolean | null;
  };
  if (
    !row ||
    !Number.isSafeInteger(row.id) ||
    row.id < 1 ||
    typeof row.name !== "string" ||
    !Number.isFinite(Number(row.price)) ||
    Number(row.price) < 0 ||
    !Number.isSafeInteger(row.stock) ||
    row.stock < 0 ||
    !row.category ||
    !Number.isSafeInteger(row.category.id) ||
    typeof row.category.name !== "string" ||
    !row.vendor ||
    !Number.isSafeInteger(row.vendor.id) ||
    typeof row.vendor.businessName !== "string" ||
    typeof row.vendor.location?.name !== "string" ||
    (row.distanceKm !== null &&
      (!Number.isFinite(row.distanceKm) || row.distanceKm < 0)) ||
    (row.nearby !== null && typeof row.nearby !== "boolean")
  )
    throw new Error(
      "The live catalogue response could not be read. Try again.",
    );
  const image =
    typeof row.imageUrl === "string" &&
    (/^https?:\/\//.test(row.imageUrl) || /^\/(?!\/)/.test(row.imageUrl))
      ? { url: row.imageUrl }
      : undefined;
  return {
    id: `live-${row.id}`,
    apiId: row.id,
    source: "live",
    name: row.name,
    description:
      typeof row.description === "string" ? row.description : undefined,
    price: Number(row.price),
    unit: row.unit || "item",
    vendor: row.vendor.businessName,
    vendorId: `api-vendor-${row.vendor.id}`,
    locality: row.vendor.location.name,
    category: categoryKey(row.category.name, row.category.id),
    apiCategoryId: row.category.id,
    categoryName: row.category.name,
    inStock: row.stock > 0,
    availableQuantity: row.stock,
    image,
    distanceKm: row.distanceKm,
    nearby: row.nearby,
  };
}
export function rememberLiveProducts(products: readonly LiveProduct[]) {
  restore();
  products.forEach((product) => {
    cache.delete(product.id);
    cache.set(product.id, product);
  });
  // Preserve public snapshots for saved-item labels, never as authority for stock or checkout.
  while (cache.size > 200) cache.delete(cache.keys().next().value!);
  try {
    localStorage.setItem(cacheKey, JSON.stringify([...cache.values()]));
  } catch {
    /* Current-visit saved labels still work. */
  }
}
function restore() {
  if (restored) return;
  restored = true;
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(cacheKey) ?? "[]");
    if (Array.isArray(rows))
      for (const row of rows.slice(-200))
        if (
          row?.source === "live" &&
          row.id === `live-${row.apiId}` &&
          Number.isSafeInteger(row.apiId) &&
          typeof row.name === "string" &&
          typeof row.vendor === "string" &&
          typeof row.locality === "string" &&
          typeof row.unit === "string" &&
          Number.isFinite(row.price) &&
          typeof row.inStock === "boolean"
        )
          cache.set(row.id, row);
  } catch {
    /* Ignore corrupt snapshots. */
  }
}
export function cachedLiveProduct(id: string | undefined) {
  restore();
  return id ? cache.get(id) : undefined;
}

async function page(query: URLSearchParams, signal: AbortSignal) {
  const result = await apiRequest<{ items: unknown[]; total: number }>(
    `products?${query}`,
    undefined,
    signal,
  );
  if (
    !result ||
    !Array.isArray(result.items) ||
    !Number.isSafeInteger(result.total) ||
    result.total < 0
  )
    throw new Error(
      "The live catalogue response could not be read. Try again.",
    );
  return { items: result.items.map(adapt), total: result.total };
}
export async function loadLiveProducts(
  locationId: number,
  scope: "nearby" | "all",
  search: string,
  signal: AbortSignal,
) {
  const query = new URLSearchParams({
    locationId: String(locationId),
    scope,
    limit: "50",
    page: "1",
  });
  if (search) query.set("search", search);
  const first = await page(query, signal);
  const products = [...first.items];
  // The current pilot API paginates before frontend multi-category/price sorting.
  for (let current = 2; current <= Math.ceil(first.total / 50); current++) {
    query.set("page", String(current));
    const next = await page(query, signal);
    products.push(...next.items);
  }
  const unique = [
    ...new Map(products.map((product) => [product.id, product])).values(),
  ];
  rememberLiveProducts(unique);
  return unique;
}
export async function loadLiveProduct(
  id: number,
  signal: AbortSignal,
  locationId?: number,
) {
  const remembered = cachedLiveProduct(`live-${id}`);
  const query = new URLSearchParams({ scope: "all", limit: "50", page: "1" });
  if (locationId) query.set("locationId", String(locationId));
  // There is no public GET /products/:id yet. Search public listings and match the exact ID.
  if (remembered) query.set("search", remembered.name.slice(0, 100));
  const first = await page(query, signal);
  let found = first.items.find((product) => product.apiId === id);
  for (
    let current = 2;
    !found && current <= Math.ceil(first.total / 50);
    current++
  ) {
    query.set("page", String(current));
    found = (await page(query, signal)).items.find(
      (product) => product.apiId === id,
    );
  }
  if (!found && remembered) {
    query.delete("search");
    query.set("page", "1");
    const all = await page(query, signal);
    found = all.items.find((product) => product.apiId === id);
    for (
      let current = 2;
      !found && current <= Math.ceil(all.total / 50);
      current++
    ) {
      query.set("page", String(current));
      found = (await page(query, signal)).items.find(
        (product) => product.apiId === id,
      );
    }
  }
  if (found) rememberLiveProducts([found]);
  return found;
}
