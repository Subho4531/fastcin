/**
 * Two-tier throttling:
 *  - per-IP sliding-window limiter (two-bucket weighted approximation)
 *  - global daily upstream quota guard
 *
 * Both fail open: if the store is missing or errors, callers proceed and the
 * enrichment layer degrades instead of rejecting traffic.
 */
import type { RedisStore } from './redis';

export interface LimitResult {
  allowed: boolean;
  remaining: number;
  /** Seconds until the window frees up; used for Retry-After. */
  resetInSeconds: number;
  /** True when the decision came from the limiter rather than fail-open. */
  degraded: boolean;
}

export interface RateLimitOptions {
  /** Requests allowed per window. */
  limit: number;
  /** Window length in seconds. */
  windowSeconds: number;
  /** Injectable clock for tests. */
  now?: () => number;
}

function windowKeys(key: string, windowSeconds: number, at: number) {
  const window = Math.floor(at / (windowSeconds * 1000));
  return {
    current: `rl:${key}:${window}`,
    previous: `rl:${key}:${window - 1}`,
    elapsedRatio: (at % (windowSeconds * 1000)) / (windowSeconds * 1000),
  };
}

export async function checkRateLimit(
  store: RedisStore | null,
  key: string,
  options: RateLimitOptions,
): Promise<LimitResult> {
  const { limit, windowSeconds } = options;
  const now = options.now ?? Date.now;

  if (!store) {
    return { allowed: true, remaining: limit, resetInSeconds: 0, degraded: true };
  }

  try {
    const at = now();
    const { current, previous, elapsedRatio } = windowKeys(key, windowSeconds, at);
    const [prevRaw] = await store.mget(previous);
    const currentCount = await store.incr(current);
    if (currentCount === 1) await store.expire(current, windowSeconds * 2);

    const prevCount = Number(prevRaw ?? 0);
    const weighted = prevCount * (1 - elapsedRatio) + currentCount;
    const remaining = Math.max(0, Math.floor(limit - weighted));

    return {
      allowed: weighted <= limit,
      remaining,
      resetInSeconds: Math.max(1, Math.ceil(windowSeconds * (1 - elapsedRatio))),
      degraded: false,
    };
  } catch {
    return { allowed: true, remaining: limit, resetInSeconds: 0, degraded: true };
  }
}

export interface QuotaResult {
  allowed: boolean;
  used: number;
  limit: number;
  degraded: boolean;
}

/** Daily cap on upstream calls so a free tier can never break the app. */
export async function checkAndConsumeQuota(
  store: RedisStore | null,
  limit: number,
  now: () => number = Date.now,
): Promise<QuotaResult> {
  if (!store) return { allowed: true, used: 0, limit, degraded: true };

  try {
    const at = now();
    const day = new Date(at).toISOString().slice(0, 10);
    const key = `quota:upstream:${day}`;
    const used = await store.incr(key);
    if (used === 1) await store.expire(key, 24 * 60 * 60);
    // Over-quota increments are not consumed retroactively; the counter may
    // overshoot the limit, which is acceptable for a guard rail.
    return { allowed: used <= limit, used, limit, degraded: false };
  } catch {
    return { allowed: true, used: 0, limit, degraded: true };
  }
}

/** Short-lived stampede lock so concurrent requests hit upstream once. */
export async function acquireFetchLock(
  store: RedisStore | null,
  id: string,
  ttlSeconds = 10,
): Promise<boolean> {
  if (!store) return true;
  try {
    return (await store.set(`lock:fetch:${id}`, '1', { nx: true, ex: ttlSeconds })) === 'OK';
  } catch {
    return true;
  }
}

export async function releaseFetchLock(store: RedisStore | null, id: string): Promise<void> {
  if (!store) return;
  try {
    await store.del(`lock:fetch:${id}`);
  } catch {
    // lock expires on its own
  }
}
