// Client-side in-memory cache untuk perpindahan menu instan (0ms)
// Dilengkapi invalidasi otomatis setiap kali terjadi mutasi data (Standar ZettBOT)

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const store = new Map<string, CacheEntry<unknown>>();
const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 menit

export const appCache = {
  get<T>(key: string, maxAgeMs = DEFAULT_TTL_MS): T | null {
    const entry = store.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > maxAgeMs) {
      store.delete(key);
      return null;
    }
    return entry.data as T;
  },

  set<T>(key: string, data: T): void {
    store.set(key, { data, timestamp: Date.now() });
  },

  invalidatePrefix(prefix: string): void {
    for (const key of store.keys()) {
      if (key.startsWith(prefix)) {
        store.delete(key);
      }
    }
  },

  invalidateAll(): void {
    store.clear();
  },
};
