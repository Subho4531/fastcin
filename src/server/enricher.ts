/**
 * Registry enrichment with batch cache, negative caching, daily quota and
 * stampede protection. Always fail-open: every failure path returns a
 * structured "unavailable" result instead of throwing.
 */
import { acquireFetchLock, checkAndConsumeQuota, releaseFetchLock } from './rateLimit';
import type { RedisStore } from './redis';

export interface EnrichmentRecord {
  id: string;
  /** 'FOUND' | 'NOT_FOUND' | 'UNAVAILABLE' */
  status: 'FOUND' | 'NOT_FOUND' | 'UNAVAILABLE';
  name: string | null;
  companyType: string | null;
  statusText: string | null;
  incorporationDate: string | null;
  source: string | null;
  fetchedAt: string;
}

export interface UpstreamAdapter {
  readonly name: string;
  /** Return a record (FOUND or NOT_FOUND); throw on transport failure. */
  fetch(id: string, signal: AbortSignal): Promise<EnrichmentRecord>;
}

export const CACHE_PREFIX = 'cin:v1:';
export const POSITIVE_TTL_SECONDS = 7 * 24 * 60 * 60;
export const NEGATIVE_TTL_SECONDS = 6 * 60 * 60;
const MAX_CONCURRENT_FETCHES = 5;
const FETCH_TIMEOUT_MS = 8_000;

export interface EnrichOptions {
  store: RedisStore | null;
  adapters: UpstreamAdapter[];
  dailyQuota?: number;
  maxConcurrent?: number;
  timeoutMs?: number;
  now?: () => number;
  fetch?: typeof globalThis.fetch;
}

export interface EnrichResponse {
  records: EnrichmentRecord[];
  hits: number;
  misses: number;
  degraded: boolean;
  quotaExceeded: boolean;
}

export function createQorpIqAdapter(fetchImpl: typeof globalThis.fetch = globalThis.fetch): UpstreamAdapter {
  return {
    name: 'qorpiq',
    async fetch(id, signal) {
      const response = await fetchImpl(`https://mcp.qorpiq.com/v1/company/${encodeURIComponent(id)}`, {
        signal,
        headers: { accept: 'application/json' },
      });
      if (response.status === 404) return notFoundRecord(id, 'qorpiq');
      if (!response.ok) throw new Error(`qorpiq responded ${response.status}`);
      const body = (await response.json()) as Record<string, unknown>;
      return {
        id,
        status: 'FOUND',
        name: stringOrNull(body.company_name ?? body.name),
        companyType: stringOrNull(body.company_type ?? body.company_class),
        statusText: stringOrNull(body.status ?? body.company_status),
        incorporationDate: stringOrNull(body.incorporation_date ?? body.date_of_incorporation),
        source: 'qorpiq',
        fetchedAt: new Date().toISOString(),
      };
    },
  };
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function notFoundRecord(id: string, source: string): EnrichmentRecord {
  return {
    id,
    status: 'NOT_FOUND',
    name: null,
    companyType: null,
    statusText: null,
    incorporationDate: null,
    source,
    fetchedAt: new Date().toISOString(),
  };
}

function unavailableRecord(id: string): EnrichmentRecord {
  return {
    id,
    status: 'UNAVAILABLE',
    name: null,
    companyType: null,
    statusText: null,
    incorporationDate: null,
    source: null,
    fetchedAt: new Date().toISOString(),
  };
}

/** Run tasks with a hard concurrency cap. */
async function runWithConcurrency<T>(items: T[], cap: number, worker: (item: T) => Promise<void>) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(cap, items.length) }, async () => {
    for (;;) {
      const index = cursor;
      cursor += 1;
      const item = items[index];
      if (item === undefined) return;
      await worker(item);
    }
  });
  await Promise.all(runners);
}

export async function enrichBatch(ids: string[], options: EnrichOptions): Promise<EnrichResponse> {
  // IDs are case-insensitive identifiers; normalize before deduplicating so a
  // paste that mixes cases costs one upstream call, not several.
  const unique = [...new Set(ids.map((id) => id.trim().toUpperCase()).filter(Boolean))];
  const { store, adapters, now = Date.now, timeoutMs = FETCH_TIMEOUT_MS } = options;

  if (!store) {
    return {
      records: unique.map(unavailableRecord),
      hits: 0,
      misses: unique.length,
      degraded: true,
      quotaExceeded: false,
    };
  }

  const keys = unique.map((id) => `${CACHE_PREFIX}${id}`);
  let cached: (string | null)[] = [];
  let degraded = false;
  try {
    cached = await store.mget(...keys);
  } catch {
    degraded = true;
  }

  const records = new Map<string, EnrichmentRecord>();
  const misses: string[] = [];

  unique.forEach((id, index) => {
    const raw = cached[index];
    if (!raw) {
      misses.push(id);
      return;
    }
    try {
      records.set(id, JSON.parse(raw) as EnrichmentRecord);
    } catch {
      misses.push(id);
    }
  });

  let quotaExceeded = false;
  const writes: string[] = [];

  await runWithConcurrency(misses, options.maxConcurrent ?? MAX_CONCURRENT_FETCHES, async (id) => {
    const locked = await acquireFetchLock(store, id);
    if (!locked) {
      // Another request is already fetching this id; serve the structural result.
      records.set(id, unavailableRecord(id));
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      for (const adapter of adapters) {
        try {
          const record = await adapter.fetch(id, controller.signal);
          records.set(id, record);
          const ttl =
            record.status === 'NOT_FOUND' ? NEGATIVE_TTL_SECONDS : POSITIVE_TTL_SECONDS;
          writes.push(`${CACHE_PREFIX}${id}`, JSON.stringify(record), String(ttl));
          return;
        } catch {
          // try the next adapter
        }
      }
      // All adapters failed. Count against quota so we stop hammering upstream.
      const quota = await checkAndConsumeQuota(store, options.dailyQuota ?? 100, now);
      if (!quota.allowed) quotaExceeded = true;
      degraded = true;
      records.set(id, unavailableRecord(id));
    } finally {
      clearTimeout(timer);
      await releaseFetchLock(store, id);
    }
  });

  // Pipelined writes: group key/value/ttl triples.
  for (let i = 0; i < writes.length; i += 3) {
    const key = writes[i];
    const value = writes[i + 1];
    const ttl = writes[i + 2];
    if (key && value && ttl) {
      try {
        await store.set(key, value, { ex: Number(ttl) });
      } catch {
        degraded = true;
      }
    }
  }

  const ordered = unique.map((id) => records.get(id) ?? unavailableRecord(id));
  return {
    records: ordered,
    hits: unique.length - misses.length,
    misses: misses.length,
    degraded,
    quotaExceeded,
  };
}
