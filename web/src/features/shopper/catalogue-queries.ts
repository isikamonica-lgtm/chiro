import { useCallback } from "react";
import { apiRequest } from "@/features/auth/session";
import {
  decodeCatalogueProducts,
  loadLiveProducts,
  type LiveCategory,
} from "./live-products";
import { usePublicCatalogueQuery } from "./public-catalogue-cache";

const productFreshMs = 60_000;
const categoryFreshMs = 30 * 60_000;
export function useCatalogueProducts(
  locationId: number | undefined,
  scope: "nearby" | "all",
  search = "",
) {
  const query = search.trim();
  const key = `products:${JSON.stringify([locationId ?? null, scope, query])}`;
  const load = useCallback(
    (signal: AbortSignal) => loadLiveProducts(locationId, scope, query, signal),
    [locationId, scope, query],
  );
  return usePublicCatalogueQuery(
    key,
    productFreshMs,
    load,
    decodeCatalogueProducts,
  );
}
function decodeCategories(value: unknown): LiveCategory[] {
  if (
    !Array.isArray(value) ||
    value.some(
      (row) =>
        !Number.isSafeInteger(row?.id) ||
        row.id < 1 ||
        typeof row.name !== "string",
    )
  )
    throw new Error("Product categories could not be read.");
  return value.map(({ id, name }) => ({ id, name }));
}
async function loadCategories(signal: AbortSignal) {
  return decodeCategories(
    await apiRequest<unknown>("categories", undefined, signal),
  );
}
export function useCatalogueCategories() {
  return usePublicCatalogueQuery(
    "categories:v1",
    categoryFreshMs,
    loadCategories,
    decodeCategories,
  );
}
