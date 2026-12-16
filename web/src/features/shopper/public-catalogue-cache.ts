import { useEffect, useMemo, useSyncExternalStore } from "react";

type Snapshot<T> = {
  data?: T;
  updatedAt: number;
  fetching: boolean;
  error: string;
};
type Stored = { key: string; updatedAt: number; data: unknown };
type Resource<T> = {
  snapshot: Snapshot<T>;
  listeners: Set<() => void>;
  ensure: (force?: boolean) => Promise<void>;
  invalidate: () => void;
};
const storageKey = "chiro.public-catalogue.v1";
const invalidationKey = "chiro.public-catalogue.invalidated.v1";
const maxAge = 24 * 60 * 60 * 1000;
const stored = new Map<string, Stored>();
const resources = new Map<string, Resource<unknown>>();
let restored = false;
function restore() {
  if (restored) return;
  restored = true;
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(rows))
      for (const row of rows.slice(-12)) {
        if (
          typeof row?.key === "string" &&
          row.key.length < 1000 &&
          Number.isFinite(row.updatedAt) &&
          row.updatedAt > 0 &&
          row.updatedAt <= Date.now() &&
          Date.now() - row.updatedAt < maxAge
        )
          stored.set(row.key, row);
      }
  } catch {
    /* Public browsing also works without persistent storage. */
  }
}
function persist() {
  const rows = [...stored.values()]
    .filter((row) => Date.now() - row.updatedAt < maxAge)
    .slice(-12);
  // Bound stored catalogue data as well as entry count. Memory caching still works at quota limits.
  while (rows.length && JSON.stringify(rows).length > 250_000) rows.shift();
  stored.clear();
  rows.forEach((row) => stored.set(row.key, row));
  try {
    localStorage.setItem(storageKey, JSON.stringify(rows));
  } catch {
    /* Memory cache remains available. */
  }
}
function resource<T>(
  key: string,
  ttl: number,
  fetcher: (signal: AbortSignal) => Promise<T>,
  decode: (value: unknown) => T,
): Resource<T> {
  const existing = resources.get(key);
  if (existing) return existing as Resource<T>;
  restore();
  let initial: T | undefined;
  const saved = stored.get(key);
  try {
    if (saved) initial = decode(saved.data);
  } catch {
    stored.delete(key);
  }
  let running:
    { controller: AbortController; promise: Promise<void> } | undefined;
  let failedAt = 0;
  const entry: Resource<T> = {
    snapshot: {
      data: initial,
      updatedAt: initial !== undefined && saved ? saved.updatedAt : 0,
      fetching: false,
      error: "",
    },
    listeners: new Set(),
    ensure(force = false) {
      if (running) return running.promise;
      if (
        !force &&
        (Date.now() - entry.snapshot.updatedAt < ttl ||
          Date.now() - failedAt < 10_000)
      )
        return Promise.resolve();
      const request = {
        controller: new AbortController(),
        promise: Promise.resolve(),
      };
      running = request;
      update({ ...entry.snapshot, fetching: true, error: "" });
      request.promise = fetcher(request.controller.signal)
        .then((data) => {
          if (running !== request || request.controller.signal.aborted) return;
          failedAt = 0;
          const updatedAt = Date.now();
          update({ data, updatedAt, fetching: false, error: "" });
          stored.delete(key);
          stored.set(key, { key, updatedAt, data });
          persist();
        })
        .catch((error: unknown) => {
          if (running !== request || request.controller.signal.aborted) return;
          failedAt = Date.now();
          update({
            ...entry.snapshot,
            fetching: false,
            error:
              error instanceof Error
                ? error.message
                : "Products could not be refreshed.",
          });
        })
        .finally(() => {
          if (running === request) running = undefined;
        });
      return request.promise;
    },
    invalidate() {
      running?.controller.abort();
      running = undefined;
      failedAt = 0;
      update({ ...entry.snapshot, updatedAt: 0, fetching: false });
      if (entry.listeners.size) void entry.ensure(true);
    },
  };
  function update(snapshot: Snapshot<T>) {
    entry.snapshot = snapshot;
    entry.listeners.forEach((listener) => listener());
  }
  // Evict unused resources only; mounted consumers and in-flight requests keep a shared entry.
  if (resources.size >= 20)
    for (const [oldKey, old] of resources) {
      if (!old.listeners.size && !old.snapshot.fetching) {
        resources.delete(oldKey);
        break;
      }
    }
  resources.set(key, entry as Resource<unknown>);
  return entry;
}

export function usePublicCatalogueQuery<T>(
  key: string,
  ttl: number,
  fetcher: (signal: AbortSignal) => Promise<T>,
  decode: (value: unknown) => T,
) {
  // The complete public query key identifies both loader and decoder across consumers.
  const entry = useMemo(
    () => resource(key, ttl, fetcher, decode),
    [key, ttl, fetcher, decode],
  );
  const snapshot = useSyncExternalStore(
    (listener) => {
      entry.listeners.add(listener);
      return () => {
        entry.listeners.delete(listener);
      };
    },
    () => entry.snapshot,
    () => entry.snapshot,
  );
  useEffect(() => {
    void entry.ensure();
  }, [entry]);
  return { ...snapshot, refresh: () => entry.ensure(true) };
}

function invalidateProducts() {
  restore();
  for (const key of stored.keys())
    if (key.startsWith("products:")) stored.delete(key);
  persist();
  for (const [key, entry] of resources)
    if (key.startsWith("products:")) entry.invalidate();
}
function invalidateCategories() {
  restore();
  stored.delete("categories:v1");
  persist();
  resources.get("categories:v1")?.invalidate();
}
export function invalidatePublicProducts() {
  invalidateProducts();
  try {
    localStorage.setItem(invalidationKey, crypto.randomUUID());
  } catch {
    /* Same-tab invalidation still works. */
  }
}
export function invalidatePublicCategories() {
  invalidateCategories();
  invalidateProducts();
  try {
    localStorage.setItem(invalidationKey, `categories:${crypto.randomUUID()}`);
  } catch {
    /* Same-tab invalidation still works. */
  }
}
window.addEventListener("storage", (event) => {
  if (event.key === invalidationKey) {
    if (event.newValue?.startsWith("categories:")) invalidateCategories();
    invalidateProducts();
  }
});
window.addEventListener("focus", () => {
  for (const entry of resources.values())
    if (entry.listeners.size) void entry.ensure();
});
