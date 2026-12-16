import { setHeader, type H3Event } from "h3";
import type admin from "firebase-admin";

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const CACHE_PREFIX = "sj:";
const inFlight = new Map<string, Promise<unknown>>();

export async function cachedFirestore<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const storage = useStorage("cache");
  const fullKey = `${CACHE_PREFIX}${key}`;
  const now = Date.now();

  const cached = await storage.getItem<CacheEntry<T>>(fullKey);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const existingPromise = inFlight.get(fullKey) as Promise<T> | undefined;
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async () => {
    try {
      const data = await fetcher();
      await storage.setItem<CacheEntry<T>>(fullKey, {
        data,
        expiresAt: Date.now() + ttlSeconds * 1000,
      });
      return data;
    } finally {
      inFlight.delete(fullKey);
    }
  })();

  inFlight.set(fullKey, promise);
  return promise;
}

export async function invalidateCachePrefix(prefix: string): Promise<void> {
  const storage = useStorage("cache");
  const keys = await storage.getKeys(`${CACHE_PREFIX}${prefix}`);
  await Promise.all(keys.map((key) => storage.removeItem(key)));
}

async function triggerPublicSiteRevalidate(prefix?: string): Promise<void> {
  try {
    const config = useRuntimeConfig();
    const url = config.sbjatiRevalidateUrl;
    const token = config.sbjatiRevalidateToken;
    if (!url || !token) return;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-revalidate-token": token,
        },
        body: JSON.stringify({ prefix }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Never fail admin mutations if the public site is cold-starting or unreachable
  }
}

export async function invalidateProductCache(): Promise<void> {
  await Promise.all([
    invalidateCachePrefix("products:"),
    invalidateCachePrefix("stats"),
    triggerPublicSiteRevalidate("products"),
  ]);
}

export async function invalidateCategoryCache(): Promise<void> {
  await Promise.all([
    invalidateCachePrefix("categories"),
    invalidateCachePrefix("stats"),
    triggerPublicSiteRevalidate("categories"),
  ]);
}

export async function invalidateSliderCache(): Promise<void> {
  await Promise.all([
    invalidateCachePrefix("sliders"),
    invalidateCachePrefix("stats"),
    triggerPublicSiteRevalidate(),
  ]);
}

export async function invalidateNewsletterCache(): Promise<void> {
  await invalidateCachePrefix("stats");
}

export function setPublicCacheHeaders(event: H3Event, maxAgeSeconds = 3600): void {
  setHeader(
    event,
    "Cache-Control",
    `public, s-maxage=${maxAgeSeconds}, stale-while-revalidate=86400`
  );
}

/**
 * Find a unique slug by querying only matching prefix documents instead of
 * reading the entire products collection.
 */
export async function findUniqueProductSlug(
  db: admin.firestore.Firestore,
  field: "slug" | "slug_en",
  baseSlug: string,
  excludeId?: string
): Promise<string> {
  const snap = await db
    .collection("products")
    .where(field, ">=", baseSlug)
    .where(field, "<=", `${baseSlug}\uf8ff`)
    .select(field)
    .get();

  const used = new Set(
    snap.docs
      .filter((doc) => !excludeId || doc.id !== excludeId)
      .map((doc) => doc.data()?.[field])
      .filter(Boolean)
  );

  let slug = baseSlug;
  let counter = 2;
  while (used.has(slug)) {
    slug = `${baseSlug}-${counter++}`;
  }
  return slug;
}
