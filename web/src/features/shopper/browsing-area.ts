import { useSyncExternalStore } from "react";
import { getSessionUserId, useSession } from "@/features/auth/session";

export type BrowsingArea = {
  id: number;
  name: string;
  countyId: number;
  townId: number;
  path: string[];
  latitude: number | null;
  longitude: number | null;
};
export type PublicLocation = {
  id: number;
  name: string;
  latitude: number | null;
  longitude: number | null;
};
const listeners = new Set<() => void>();
const snapshots = new Map<string, BrowsingArea | null>();
const areaKey = () => `chiro.browsing-area.v1.${getSessionUserId() ?? "guest"}`;
function read(key: string): BrowsingArea | null {
  if (snapshots.has(key)) return snapshots.get(key)!;
  let area: BrowsingArea | null = null;
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      value &&
      Number.isSafeInteger(value.id) &&
      value.id > 0 &&
      typeof value.name === "string" &&
      Number.isSafeInteger(value.countyId) &&
      Number.isSafeInteger(value.townId) &&
      Array.isArray(value.path) &&
      value.path.every((part: unknown) => typeof part === "string") &&
      (value.latitude === null ||
        (Number.isFinite(value.latitude) && Math.abs(value.latitude) <= 90)) &&
      (value.longitude === null ||
        (Number.isFinite(value.longitude) && Math.abs(value.longitude) <= 180))
    )
      area = value;
  } catch {
    /* Browsing stays available without persistent storage. */
  }
  snapshots.set(key, area);
  return area;
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function useBrowsingArea() {
  useSession();
  const key = areaKey();
  return useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
}
export function chooseBrowsingArea(area: BrowsingArea | null) {
  const key = areaKey();
  let persisted = true;
  try {
    if (area) localStorage.setItem(key, JSON.stringify(area));
    else localStorage.removeItem(key);
  } catch {
    persisted = false;
  }
  snapshots.set(key, area);
  listeners.forEach((listener) => listener());
  return persisted;
}
window.addEventListener("storage", (event) => {
  if (event.key === null || event.key.startsWith("chiro.browsing-area.v1.")) {
    snapshots.clear();
    listeners.forEach((listener) => listener());
  }
});

export function distanceBetween(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
) {
  const rad = (value: number) => (value * Math.PI) / 180;
  const gap =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, gap)));
}
