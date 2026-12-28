/**
 * ElysiaJS application. Deployed as Vercel serverless functions via
 * `api/v1/*.ts` (sharing `api/_handler.ts`), mounted in Vite dev by
 * `vite.apiDevServer.ts`, and constructed in tests with a memory store.
 *
 * The deterministic layer is `src/core` unchanged: `/validate` must return
 * exactly what `parseBatch` returns for the same input.
 */
import { Elysia, t } from 'elysia';
import { parseBatch } from '../core';
import { enrichBatch, createQorpIqAdapter, type UpstreamAdapter } from './enricher';
import { checkRateLimit } from './rateLimit';
import { createStoreFromEnv, type RedisStore } from './redis';

export const VALIDATE_LIMIT = { limit: 60, windowSeconds: 60 };
export const ENRICH_LIMIT = { limit: 30, windowSeconds: 60 };
export const MAX_VALIDATE_IDS = 10_000;
export const MAX_ENRICH_IDS = 50;
export const DEFAULT_DAILY_UPSTREAM_QUOTA = 100;

export interface AppOptions {
  /** Null means Redis is not configured; enrichment degrades. */
  store?: RedisStore | null;
  adapters?: UpstreamAdapter[];
  dailyQuota?: number;
  now?: () => number;
}

/** Best-effort client identity for per-IP limits. */
function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
  return request.headers.get('x-real-ip') ?? 'unknown';
}

function applyHeaders(set: { headers: Record<string, string | number | undefined> }, values: Record<string, number | string>) {
  for (const [name, value] of Object.entries(values)) {
    set.headers[name.toLowerCase()] = String(value);
  }
}

export function createApp(options: AppOptions = {}) {
  const store = options.store === undefined ? createStoreFromEnv() : options.store;
  const adapters = options.adapters ?? (store ? [createQorpIqAdapter()] : []);
  const now = options.now ?? Date.now;
  const dailyQuota = options.dailyQuota ?? DEFAULT_DAILY_UPSTREAM_QUOTA;

  return new Elysia({ prefix: '/api/v1' })
    .onError(({ code, set }) => {
      if (code === 'VALIDATION') {
        set.status = 400;
        return { error: 'VALIDATION', message: 'Request body did not match the schema.' };
      }
      return undefined;
    })
    .get('/health', async ({ set }) => {
      let redis = false;
      if (store) {
        try {
          await store.get('health:ping');
          redis = true;
        } catch {
          redis = false;
        }
      }
      set.headers['cache-control'] = 'no-store';
      return { ok: true, redis };
    })
    .post(
      '/validate',
      async ({ body, request, set }) => {
        const limit = await checkRateLimit(store, `validate:${clientKey(request)}`, {
          ...VALIDATE_LIMIT,
          now,
        });
        applyHeaders(set, { 'X-RateLimit-Remaining': limit.remaining, 'cache-control': 'no-store' });
        if (!limit.allowed) {
          set.status = 429;
          set.headers['retry-after'] = String(limit.resetInSeconds);
          return { error: 'RATE_LIMITED', message: 'Too many validate requests; retry shortly.' };
        }

        const result = parseBatch(body.ids.join('\n'));
        return result;
      },
      {
        body: t.Object({ ids: t.Array(t.String({ maxLength: 32 }), { minItems: 1, maxItems: MAX_VALIDATE_IDS }) }),
      },
    )
    .post(
      '/enrich',
      async ({ body, request, set }) => {
        const unique = [...new Set(body.ids.map((id) => id.trim().toUpperCase()).filter(Boolean))];
        if (unique.length > MAX_ENRICH_IDS) {
          set.status = 400;
          return {
            error: 'TOO_MANY_IDS',
            message: `At most ${MAX_ENRICH_IDS} unique IDs may be enriched per request.`,
          };
        }

        const limit = await checkRateLimit(store, `enrich:${clientKey(request)}`, {
          ...ENRICH_LIMIT,
          now,
        });
        applyHeaders(set, {
          'X-RateLimit-Remaining': limit.remaining,
          'X-Cache-Hits': 0,
          'X-Cache-Misses': 0,
          'cache-control': 'no-store',
        });
        if (!limit.allowed) {
          set.status = 429;
          set.headers['retry-after'] = String(limit.resetInSeconds);
          return { error: 'RATE_LIMITED', message: 'Too many enrich requests; retry shortly.' };
        }

        const result = await enrichBatch(unique, { store, adapters, dailyQuota, now });
        applyHeaders(set, {
          'X-Cache-Hits': result.hits,
          'X-Cache-Misses': result.misses,
        });
        if (result.quotaExceeded) {
          return {
            ...result,
            fallback: 'Registry check unavailable — showing structural decode',
          };
        }
        return result;
      },
      {
        body: t.Object({ ids: t.Array(t.String({ maxLength: 32 }), { minItems: 1, maxItems: MAX_ENRICH_IDS * 4 }) }),
      },
    );
}

export type App = ReturnType<typeof createApp>;
