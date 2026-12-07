export interface GeoPoint {
  lat: number;
  lon: number;
  displayName: string;
}

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const MIN_INTERVAL_MS = 1100;

const cache = new Map<string, Promise<GeoPoint | null>>();
let queue: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const throttled = <T>(fn: () => Promise<T>): Promise<T> => {
  const run = queue.then(async () => {
    const wait = Math.max(0, MIN_INTERVAL_MS - (Date.now() - lastRequestAt));
    if (wait > 0) await sleep(wait);
    lastRequestAt = Date.now();
    return fn();
  });
  queue = run.catch(() => {});
  return run;
};

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
}

export const geocodeAddress = (query: string): Promise<GeoPoint | null> => {
  const key = query.trim().toLowerCase();
  if (!key) return Promise.resolve(null);

  const cached = cache.get(key);
  if (cached) return cached;

  const promise = throttled(async (): Promise<GeoPoint | null> => {
    try {
      const url = `${NOMINATIM_URL}?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) return null;
      const data = (await res.json()) as NominatimResult[];
      if (!data.length) return null;
      const first = data[0];
      return {
        lat: Number(first.lat),
        lon: Number(first.lon),
        displayName: first.display_name,
      };
    } catch {
      return null;
    }
  });

  cache.set(key, promise);
  return promise;
};
