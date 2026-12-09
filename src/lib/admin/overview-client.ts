const OVERVIEW_CACHE_TTL_MS = 15_000;

interface CacheEntry {
  data: unknown;
  fetchedAt: number;
}

let cachedEntry: CacheEntry | null = null;
let inflightRequest: Promise<unknown> | null = null;

/** Returns cached admin overview data if still fresh within the short TTL. */
export function getCachedAdminOverview<T>(): T | null {
  if (!cachedEntry) return null;
  if (Date.now() - cachedEntry.fetchedAt > OVERVIEW_CACHE_TTL_MS) {
    return null;
  }
  return cachedEntry.data as T;
}

/**
 * Fetches `/api/admin/overview` with in-flight deduplication and short-TTL
 * caching so navigating between Admin tabs avoids redundant DB round-trips.
 */
export async function fetchAdminOverview<T>(
  errorMessage = "Failed to load admin overview",
): Promise<T> {
  const fresh = getCachedAdminOverview<T>();
  if (fresh) return fresh;

  if (inflightRequest) {
    return (await inflightRequest) as T;
  }

  inflightRequest = fetch("/api/admin/overview", { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) throw new Error(errorMessage);
      const body = await res.json();
      cachedEntry = { data: body, fetchedAt: Date.now() };
      return body;
    })
    .finally(() => {
      inflightRequest = null;
    });

  return (await inflightRequest) as T;
}
