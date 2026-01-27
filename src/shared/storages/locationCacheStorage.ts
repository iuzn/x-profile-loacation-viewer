import {
  BaseStorage,
  createStorage,
  StorageType,
} from '@/shared/storages/base';

export interface LocationCacheEntry {
  location: string | null;
  expiry: number; // Unix timestamp
  cachedAt: number; // Unix timestamp
}

export interface LocationCacheData {
  [username: string]: LocationCacheEntry;
}

export const CACHE_EXPIRY_DAYS = 30; // Cache for 30 days
export const NULL_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // Retry null results after 24 hours

const storage = createStorage<LocationCacheData>(
  'twitter_location_cache',
  {},
  {
    storageType: StorageType.Local,
    liveUpdate: true,
  },
);

/**
 * Location cache storage - stores user locations with expiry
 */
const locationCacheStorage: BaseStorage<LocationCacheData> = {
  ...storage,
};

/**
 * Get cached location for a username
 */
export async function getCachedLocation(
  username: string,
): Promise<string | null | undefined> {
  const cache = await locationCacheStorage.get();
  const entry = cache[username];

  if (!entry) {
    return undefined; // Not cached
  }

  const now = Date.now();

  // Check if expired
  if (entry.expiry && entry.expiry <= now) {
    return undefined; // Expired
  }

  return entry.location;
}

/**
 * Set cached location for a username
 */
export async function setCachedLocation(
  username: string,
  location: string | null,
  ttlMs?: number,
): Promise<void> {
  const cache = await locationCacheStorage.get();
  const now = Date.now();
  const expiry =
    now +
    (ttlMs ??
      (location === null
        ? NULL_CACHE_TTL_MS
        : CACHE_EXPIRY_DAYS * 24 * 60 * 60 * 1000));

  await locationCacheStorage.set({
    ...cache,
    [username]: {
      location,
      expiry,
      cachedAt: now,
    },
  });
}

/**
 * Remove expired entries from cache
 */
export async function cleanExpiredEntries(): Promise<void> {
  const cache = await locationCacheStorage.get();
  const now = Date.now();
  const cleaned: LocationCacheData = {};

  for (const [username, entry] of Object.entries(cache)) {
    if (entry.expiry && entry.expiry > now) {
      cleaned[username] = entry;
    }
  }

  await locationCacheStorage.set(cleaned);
}

export default locationCacheStorage;
