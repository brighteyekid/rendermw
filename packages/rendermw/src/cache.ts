/**
 * Internal structure for a cached entry.
 */
interface CacheEntry {
  value: string;
  expiresAt: number; // Unix timestamp in milliseconds
}

/**
 * In-memory TTL cache for rendered HTML strings.
 *
 * Expired entries are lazily evicted on read. When full, the least recently
 * used entry is evicted, so there is no timer to clean up.
 *
 * @example
 * const cache = new RenderCache();
 * cache.set('/products/shoes', '<html>...</html>', 3600);
 * const html = cache.get('/products/shoes'); // returns HTML or null if expired
 */
export class RenderCache {
  private readonly store = new Map<string, CacheEntry>();

  /**
   * @param maxEntries - Maximum number of entries to hold. Default: 1000.
   * @throws RangeError if `maxEntries` is not a positive integer.
   */
  constructor(private readonly maxEntries = 1000) {
    if (!Number.isInteger(maxEntries) || maxEntries < 1) {
      throw new RangeError('[rendermw] maxEntries must be a positive integer');
    }
  }

  /**
   * Retrieves a cached HTML string for the given key.
   * Returns `null` if the entry does not exist or has expired.
   * Expired entries are deleted on access (lazy eviction).
   *
   * @param key - Cache key (typically request path + stringified query).
   */
  get(key: string): string | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    this.store.delete(key);
    if (Date.now() >= entry.expiresAt) return null;

    // Re-inserting moves the entry to the end of the Map: most recently used.
    this.store.set(key, entry);

    return entry.value;
  }

  /**
   * Stores an HTML string under the given key with a TTL.
   * A TTL that is zero, negative or NaN stores nothing and drops any existing entry.
   *
   * @param key        - Cache key.
   * @param value      - HTML string to cache.
   * @param ttlSeconds - Time-to-live in seconds.
   */
  set(key: string, value: string, ttlSeconds: number): void {
    this.store.delete(key);
    if (!(ttlSeconds > 0)) return;

    if (this.store.size >= this.maxEntries) {
      this.store.delete(this.store.keys().next().value as string);
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  /**
   * Removes a single entry from the cache.
   *
   * @param key - Cache key to remove.
   */
  delete(key: string): void {
    this.store.delete(key);
  }

  /**
   * Removes all entries from the cache.
   */
  clear(): void {
    this.store.clear();
  }

  /**
   * Returns the current number of entries in the cache.
   * Note: this includes entries that may have expired but not yet been evicted.
   */
  size(): number {
    return this.store.size;
  }
}
