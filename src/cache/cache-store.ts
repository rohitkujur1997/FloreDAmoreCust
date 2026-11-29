type Entry = { value: unknown; expiresAt: number };
type Storage = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; removeItem(key: string): Promise<void> };
const STORAGE_KEY = 'flore:read-cache:v1';
export function createReadCache(storage: Storage, now = Date.now) {
  const entries = new Map<string, Entry>();
  const pending = new Map<string, Promise<unknown>>();
  const listeners = new Set<() => void>();
  let generation = 0;
  let clearing: Promise<void> | undefined;
  let writes = Promise.resolve();
  let loaded: Promise<void> | undefined;
  const hydrate = () => loaded ??= storage.getItem(STORAGE_KEY).then(raw => {
    if (!raw) return;
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows)) return;
    for (const row of rows.slice(-12)) {
      if (typeof row?.key === 'string' && row.key.startsWith('menu:') && typeof row.expiresAt === 'number' && row.expiresAt > now() && row.expiresAt <= now() + 300_000) entries.set(row.key, { value: row.value, expiresAt: row.expiresAt });
    }
  }).catch(() => undefined);
  const persist = () => {
    const rows = [...entries].filter(([key, value]) => key.startsWith('menu:') && value.expiresAt > now()).slice(-12).map(([key, value]) => ({ key, ...value }));
    const serialized = JSON.stringify(rows);
    writes = writes.catch(() => undefined).then(() => serialized.length <= 1_000_000 ? storage.setItem(STORAGE_KEY, serialized) : storage.removeItem(STORAGE_KEY));
    return writes.catch(() => undefined);
  };
  return {
    version: () => generation,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    async get<T>(key: string, ttl: number, fetch: () => Promise<T>, force = false): Promise<T> {
      await clearing;
      const epoch = generation;
      await hydrate();
      if (epoch !== generation) throw new Error('Cache cleared. Please try again.');
      const cached = entries.get(key);
      if (!force && cached && cached.expiresAt > now()) return cached.value as T;
      if (pending.has(key)) return pending.get(key) as Promise<T>;
      const request = fetch().then(async value => {
        if (epoch === generation) {
          entries.delete(key);
          entries.set(key, { value, expiresAt: now() + ttl });
          for (const [entryKey, entry] of entries) if (entry.expiresAt <= now()) entries.delete(entryKey);
          while (entries.size > 100) entries.delete(entries.keys().next().value!);
          if (key.startsWith('menu:')) await persist();
        }
        return value;
      }).finally(() => { if (pending.get(key) === request) pending.delete(key); });
      pending.set(key, request);
      return request;
    },
    clear(): Promise<void> {
      if (clearing) return clearing;
      generation++;
      clearing = (async () => {
        await loaded;
        entries.clear();
        pending.clear();
        await writes.catch(() => undefined);
        await storage.removeItem(STORAGE_KEY);
      })().finally(() => {
        clearing = undefined;
        for (const listener of listeners) listener();
      });
      return clearing;
    },
  };
}
