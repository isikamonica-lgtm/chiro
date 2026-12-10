import { ApiError, apiRequest } from "@/features/auth/session";
import type { SampleProduct } from "./products";
import { browseCategories } from "@/features/browse/categories";

export type LiveProduct = SampleProduct & {
  source: "live";
  apiId: number;
  apiCategoryId: number;
  categoryName: string;
  distanceKm: number | null;
  nearby: boolean | null;
  storeImage?: SampleProduct["image"];
};
export type LiveCategory = { id: number; name: string };
const cacheKey = "chiro.public-product-snapshots.v1";
const cache = new Map<string, LiveProduct>();
let restored = false;
export const categoryKey = (name: string, id: number) =>
  browseCategories["/products"].find(
    (category) => category.label.toLowerCase() === name.toLowerCase(),
  )?.slug ?? `api-${id}`;

export function liveProductImage(value: unknown) {
  return typeof value === "string" &&
    (/^https?:\/\//i.test(value) || /^\/(?!\/)/.test(value))
    ? { url: value }
    : undefined;
}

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
    media?: { url: string; resourceType: "image" | "video" }[];
  };
  if (
    !row ||
    !Number.isSafeInteger(row.id) ||
    row.id < 1 ||
    typeof row.name !== "string" ||
    typeof row.unit !== "string" ||
    !row.unit.trim() ||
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
  const image = liveProductImage(row.imageUrl);
  if (
    row.media !== undefined &&
    (!Array.isArray(row.media) || row.media.length > 6)
  )
    throw new Error("Product media could not be read.");
  const media = row.media?.map((item) => {
    const source = liveProductImage(item?.url);
    if (!source || !["image", "video"].includes(item.resourceType))
      throw new Error("Product media could not be read.");
    return item.resourceType === "video"
      ? { kind: "video" as const, url: source.url }
      : { kind: "image" as const, image: source };
  });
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
    media,
    storeImage: liveProductImage(
      (row.vendor as { imageUrl?: string | null }).imageUrl,
    ),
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

// Decode persisted public display data through the same checks as API responses.
export function decodeCatalogueProducts(value: unknown): LiveProduct[] {
  if (!Array.isArray(value)) throw new Error("Invalid saved products");
  return value.map((row) => {
    if (
      !row ||
      row.source !== "live" ||
      row.id !== `live-${row.apiId}` ||
      typeof row.vendorId !== "string" ||
      !/^api-vendor-[1-9]\d*$/.test(row.vendorId)
    )
      throw new Error("Invalid saved product");
    return adapt({
      id: row.apiId,
      name: row.name,
      description: row.description,
      price: row.price,
      unit: row.unit,
      stock: row.availableQuantity,
      imageUrl: row.image?.url ?? null,
      category: { id: row.apiCategoryId, name: row.categoryName },
      vendor: {
        id: Number(row.vendorId.slice(11)),
        businessName: row.vendor,
        location: { name: row.locality },
        imageUrl: row.storeImage?.url,
      },
      distanceKm: row.distanceKm,
      nearby: row.nearby,
    });
  });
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
  locationId: number | undefined,
  scope: "nearby" | "all",
  search: string,
  signal: AbortSignal,
) {
  const query = new URLSearchParams({
    scope,
    limit: "50",
    page: "1",
  });
  if (locationId !== undefined) query.set("locationId", String(locationId));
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
  const query = new URLSearchParams();
  if (locationId !== undefined) query.set("locationId", String(locationId));
  try {
    const value = await apiRequest<unknown>(
      `products/${id}${query.size ? `?${query}` : ""}`,
      undefined,
      signal,
    );
    const product = adapt(value);
    if (product.apiId !== id)
      throw new Error(
        "The product response did not match this listing. Please try again.",
      );
    rememberLiveProducts([product]);
    return product;
  } catch (error) {
    // A missing browsing location also returns 404; keep that distinct from a missing product.
    if (
      error instanceof ApiError &&
      error.status === 404 &&
      error.message === "Product not found"
    )
      return undefined;
    throw error;
  }
}
