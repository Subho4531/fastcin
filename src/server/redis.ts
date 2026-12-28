/**
 * Redis layer, deliberately narrowed to a small interface.
 *
 * The Upstash client is HTTP/REST based, which is what makes it usable from
 * serverless functions without TCP pools. We only need MGET/SET/INCR/EXPIRE,
 * so production uses `createUpstashStore()` and tests/local dev use
 * `createMemoryStore()` with identical semantics.
 */
import { Redis } from '@upstash/redis';

export interface SetOptions {
  /** Expiry in seconds. */
  ex?: number;
  /** Only set when the key does not exist (stampede lock). */
  nx?: boolean;
}

export interface RedisStore {
  readonly kind: 'upstash' | 'memory';
  mget(...keys: string[]): Promise<(string | null)[]>;
  get(key: string): Promise<string | null>;
  /** Returns null when `nx` is set and the key already exists. */
  set(key: string, value: string, options?: SetOptions): Promise<'OK' | null>;
  incr(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  del(...keys: string[]): Promise<number>;
}

function createUpstashStore(url: string, token: string): RedisStore {
  const redis = new Redis({ url, token });
  return {
    kind: 'upstash',
    async mget(...keys) {
      if (keys.length === 0) return [];
      return (await redis.mget<(string | null)[]>(...keys)) ?? keys.map(() => null);
    },
    get: (key) => redis.get<string>(key),
    async set(key, value, options) {
      if (options?.nx) {
        const result =
          options.ex !== undefined
            ? await redis.set(key, value, { nx: true, ex: options.ex })
            : await redis.set(key, value, { nx: true });
        return result === 'OK' ? 'OK' : null;
      }
      if (options?.ex !== undefined) await redis.set(key, value, { ex: options.ex });
      else await redis.set(key, value);
      return 'OK';
    },
    incr: (key) => redis.incr(key),
    expire: (key, seconds) => redis.expire(key, seconds),
    del: (...keys) => redis.del(...keys),
  };
}

interface MemoryEntry {
  value: string;
  expiresAt: number | null;
}

/** In-process store with TTL semantics; used by tests and Redis-less deploys. */
export function createMemoryStore(now: () => number = Date.now): RedisStore {
  const data = new Map<string, MemoryEntry>();

  const live = (key: string): MemoryEntry | undefined => {
    const entry = data.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt !== null && entry.expiresAt <= now()) {
      data.delete(key);
      return undefined;
    }
    return entry;
  };

  return {
    kind: 'memory',
    async mget(...keys) {
      return keys.map((key) => live(key)?.value ?? null);
    },
    async get(key) {
      return live(key)?.value ?? null;
    },
    async set(key, value, options) {
      if (options?.nx && live(key)) return null;
      data.set(key, {
        value,
        expiresAt: options?.ex ? now() + options.ex * 1000 : null,
      });
      return 'OK';
    },
    async incr(key) {
      const entry = live(key);
      const next = (entry ? Number(entry.value) : 0) + 1;
      data.set(key, { value: String(next), expiresAt: entry?.expiresAt ?? null });
      return next;
    },
    async expire(key, seconds) {
      const entry = live(key);
      if (!entry) return 0;
      entry.expiresAt = now() + seconds * 1000;
      return 1;
    },
    async del(...keys) {
      let removed = 0;
      for (const key of keys) if (data.delete(key)) removed += 1;
      return removed;
    },
  };
}

export interface RedisEnv {
  url?: string;
  token?: string;
}

/**
 * Returns a store, or null when Redis is not configured. Callers must treat
 * null as "degrade gracefully" rather than an error (fail-open).
 */
export function createStoreFromEnv(
  env: RedisEnv = {
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  },
): RedisStore | null {
  const { url, token } = env;
  if (!url || !token) return null;
  return createUpstashStore(url, token);
}
