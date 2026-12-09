const store = new Map();
const MAX_ENTRIES = 500;
const DEFAULT_TTL = 24 * 60 * 60 * 1000;

export function makeKey(source, form) {
  return JSON.stringify([
    source,
    form.searchStr.trim().toLowerCase().replace(/\s+/g, " "),
    form.eraObject,
    form.arOnly === true,
    form.page ?? 1,
    form.discipline ?? 'All',
  ]);
}

export function cached(key, fn, ttl = DEFAULT_TTL) {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) {
    console.log("cache hit:", key);
    store.delete(key);       
    store.set(key, hit);
    return hit.promise;
  }

  const promise = fn().catch((err) => {
    if (store.get(key)?.promise === promise) store.delete(key); 
    throw err;
  });

  store.set(key, { promise, expires: Date.now() + ttl });
  if (store.size > MAX_ENTRIES) store.delete(store.keys().next().value); 
  return promise;
}