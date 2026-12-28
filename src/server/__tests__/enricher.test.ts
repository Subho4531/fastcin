import { describe, expect, it } from 'vitest';
import { CACHE_PREFIX, enrichBatch } from '../enricher';
import { createMemoryStore } from '../redis';
import { fakeAdapter } from './helpers';

describe('enrichBatch', () => {
  it('fetches misses, caches them, and serves hits on the second call', async () => {
    const store = createMemoryStore();
    const adapter = fakeAdapter();
    const first = await enrichBatch(['AAA-1234', 'BBB-5678'], { store, adapters: [adapter] });
    expect(first).toMatchObject({ hits: 0, misses: 2, degraded: false });
    expect(first.records.map((r) => r.status)).toEqual(['FOUND', 'FOUND']);
    expect(adapter.calls).toBe(2);

    const second = await enrichBatch(['AAA-1234', 'BBB-5678'], { store, adapters: [adapter] });
    expect(second).toMatchObject({ hits: 2, misses: 0 });
    expect(adapter.calls).toBe(2);
    expect(await store.get(`${CACHE_PREFIX}AAA-1234`)).toContain('FOUND');
  });

  it('deduplicates repeated IDs', async () => {
    const store = createMemoryStore();
    const adapter = fakeAdapter();
    const result = await enrichBatch(['AAA-1234', 'AAA-1234', 'aaa-1234'], {
      store,
      adapters: [adapter],
    });
    expect(result.records).toHaveLength(1);
    expect(adapter.calls).toBe(1);
  });

  it('negative-caches NOT_FOUND results', async () => {
    const store = createMemoryStore();
    const adapter = fakeAdapter((id) => ({
      id,
      status: 'NOT_FOUND',
      name: null,
      companyType: null,
      statusText: null,
      incorporationDate: null,
      source: 'fake',
      fetchedAt: '2026-01-01T00:00:00.000Z',
    }));
    const first = await enrichBatch(['ZZZ-0000'], { store, adapters: [adapter] });
    expect(first.records[0]?.status).toBe('NOT_FOUND');
    const second = await enrichBatch(['ZZZ-0000'], { store, adapters: [adapter] });
    expect(second.hits).toBe(1);
    expect(adapter.calls).toBe(1);
  });

  it('falls back to the next adapter when the first throws', async () => {
    const store = createMemoryStore();
    const primary = fakeAdapter(() => 'throw');
    const secondary = fakeAdapter((id) => ({
      id,
      status: 'FOUND',
      name: 'from secondary',
      companyType: null,
      statusText: null,
      incorporationDate: null,
      source: 'secondary',
      fetchedAt: '2026-01-01T00:00:00.000Z',
    }));
    const result = await enrichBatch(['AAA-1234'], { store, adapters: [primary, secondary] });
    expect(result.records[0]).toMatchObject({ status: 'FOUND', source: 'secondary' });
  });

  it('returns UNAVAILABLE and does not throw when every adapter fails', async () => {
    const store = createMemoryStore();
    const result = await enrichBatch(['AAA-1234'], {
      store,
      adapters: [fakeAdapter(() => 'throw')],
    });
    expect(result.degraded).toBe(true);
    expect(result.records[0]?.status).toBe('UNAVAILABLE');
  });

  it('flags quotaExceeded once the daily quota is gone', async () => {
    const store = createMemoryStore();
    const result = await enrichBatch(['AAA-1234', 'BBB-5678'], {
      store,
      adapters: [fakeAdapter(() => 'throw')],
      dailyQuota: 1,
    });
    expect(result.quotaExceeded).toBe(true);
  });

  it('degrades without a store', async () => {
    const result = await enrichBatch(['AAA-1234'], { store: null, adapters: [] });
    expect(result).toMatchObject({ degraded: true, hits: 0, misses: 1 });
    expect(result.records[0]?.status).toBe('UNAVAILABLE');
  });

  it('caps concurrency', async () => {
    const store = createMemoryStore();
    let inFlight = 0;
    let peak = 0;
    const slow = {
      name: 'slow',
      async fetch(id: string) {
        inFlight += 1;
        peak = Math.max(peak, inFlight);
        await new Promise((resolve) => setTimeout(resolve, 5));
        inFlight -= 1;
        return {
          id,
          status: 'FOUND' as const,
          name: id,
          companyType: null,
          statusText: null,
          incorporationDate: null,
          source: 'slow',
          fetchedAt: '2026-01-01T00:00:00.000Z',
        };
      },
    };
    await enrichBatch(Array.from({ length: 20 }, (_, i) => `ID${i}-0000`), {
      store,
      adapters: [slow],
      maxConcurrent: 5,
    });
    expect(peak).toBeLessThanOrEqual(5);
  });
});
