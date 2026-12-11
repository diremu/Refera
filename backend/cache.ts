import type { SearchForm } from "./types.ts";

interface CacheEntry {
  promise: Promise<unknown>;
  expires: number;
}

const store = new Map<string, CacheEntry>();
const MAX_ENTRIES = 500;
const DEFAULT_TTL = 24 * 60 * 60 * 1000;

export function makeKey(source: string, form: SearchForm): string {
  return JSON.stringify([
    source,
    form.searchStr.trim().toLowerCase().replace(/\s+/g, " "),
    form.eraObject,
    form.arOnly === true,
    form.page ?? 1,
    form.discipline ?? "All",
  ]);
}

export function cached<T>(
  key: string,
  fn: () => Promise<T>,
  ttl = DEFAULT_TTL,
): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) {
    console.log("cache hit:", key);
    store.delete(key);
    store.set(key, hit);
    return hit.promise as Promise<T>;
  }

  const promise: Promise<T> = fn().catch((err: unknown) => {
    if (store.get(key)?.promise === promise) store.delete(key);
    throw err;
  });

  store.set(key, { promise, expires: Date.now() + ttl });
  if (store.size > MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest !== undefined) store.delete(oldest);
  }
  return promise;
}
