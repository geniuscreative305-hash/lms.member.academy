// Client-side In-Memory + SessionStorage SWR Cache
// Menjamin perpindahan menu instan (0ms) dan reload cepat, dengan invalidasi otomatis saat mutasi data.

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const store = new Map<string, CacheEntry<unknown>>();
const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 menit
const STORAGE_PREFIX = 'academy_ai_cache_v2:';
let activeNamespace = 'default';

function scopedKey(key: string): string {
  return `${activeNamespace}:${key}`;
}

function readFromSession<T>(fullKey: string, maxAgeMs: number): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_PREFIX + fullKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (!parsed || typeof parsed.timestamp !== 'number') return null;
    if (Date.now() - parsed.timestamp > maxAgeMs) {
      window.sessionStorage.removeItem(STORAGE_PREFIX + fullKey);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeToSession<T>(fullKey: string, entry: CacheEntry<T>): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(entry);
    // Hindari memenuhi quota sessionStorage untuk payload > 250KB
    if (serialized.length < 250_000) {
      window.sessionStorage.setItem(STORAGE_PREFIX + fullKey, serialized);
    }
  } catch {
    // Abaikan jika private mode / quota penuh
  }
}

export const appCache = {
  setNamespace(ns: string): void {
    activeNamespace = ns || 'default';
  },

  get<T>(key: string, maxAgeMs = DEFAULT_TTL_MS): T | null {
    const fullKey = scopedKey(key);
    const entry = store.get(fullKey);
    if (entry) {
      if (Date.now() - entry.timestamp <= maxAgeMs) {
        return entry.data as T;
      }
      store.delete(fullKey);
    }

    const fromSession = readFromSession<T>(fullKey, maxAgeMs);
    if (fromSession !== null) {
      store.set(fullKey, { data: fromSession, timestamp: Date.now() });
      return fromSession;
    }
    return null;
  },

  set<T>(key: string, data: T): void {
    const fullKey = scopedKey(key);
    const entry: CacheEntry<T> = { data, timestamp: Date.now() };
    store.set(fullKey, entry);
    writeToSession(fullKey, entry);
  },

  invalidatePrefix(prefix: string): void {
    const scopedPrefix = scopedKey(prefix);
    for (const key of store.keys()) {
      if (key.startsWith(scopedPrefix)) {
        store.delete(key);
      }
    }
    if (typeof window !== 'undefined') {
      try {
        const storagePrefix = STORAGE_PREFIX + scopedPrefix;
        const toRemove: string[] = [];
        for (let i = 0; i < window.sessionStorage.length; i += 1) {
          const k = window.sessionStorage.key(i);
          if (k && k.startsWith(storagePrefix)) toRemove.push(k);
        }
        toRemove.forEach((k) => window.sessionStorage.removeItem(k));
      } catch {
        // ignore
      }
    }
  },

  invalidateAll(): void {
    store.clear();
    if (typeof window !== 'undefined') {
      try {
        const toRemove: string[] = [];
        for (let i = 0; i < window.sessionStorage.length; i += 1) {
          const k = window.sessionStorage.key(i);
          if (k && k.startsWith(STORAGE_PREFIX)) toRemove.push(k);
        }
        toRemove.forEach((k) => window.sessionStorage.removeItem(k));
      } catch {
        // ignore
      }
    }
  },
};
