import { describe, expect, it } from 'vitest';
import {
  acquireFetchLock,
  checkAndConsumeQuota,
  checkRateLimit,
  releaseFetchLock,
} from '../rateLimit';
import { createMemoryStore } from '../redis';

function clock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms: number) => (t += ms) };
}

describe('sliding-window rate limit', () => {
  it('allows up to the limit and then rejects', async () => {
    const store = createMemoryStore();
    const { now } = clock();
    const options = { limit: 3, windowSeconds: 60, now };
    const results = [];
    for (let i = 0; i < 4; i += 1) results.push(await checkRateLimit(store, 'k', options));
    expect(results.map((r) => r.allowed)).toEqual([true, true, true, false]);
    expect(results[3]?.remaining).toBe(0);
  });

  it('isolates keys', async () => {
    const store = createMemoryStore();
    const { now } = clock();
    const options = { limit: 1, windowSeconds: 60, now };
    expect((await checkRateLimit(store, 'a', options)).allowed).toBe(true);
    expect((await checkRateLimit(store, 'a', options)).allowed).toBe(false);
    expect((await checkRateLimit(store, 'b', options)).allowed).toBe(true);
  });

  it('recovers after the window passes', async () => {
    const store = createMemoryStore();
    const c = clock();
    const options = { limit: 1, windowSeconds: 60, now: c.now };
    expect((await checkRateLimit(store, 'k', options)).allowed).toBe(true);
    expect((await checkRateLimit(store, 'k', options)).allowed).toBe(false);
    c.advance(121_000);
    expect((await checkRateLimit(store, 'k', options)).allowed).toBe(true);
  });

  it('fails open without a store', async () => {
    const result = await checkRateLimit(null, 'k', { limit: 1, windowSeconds: 60 });
    expect(result).toMatchObject({ allowed: true, degraded: true });
  });
});

describe('daily upstream quota', () => {
  it('consumes and blocks past the limit', async () => {
    const store = createMemoryStore();
    const { now } = clock();
    const first = await checkAndConsumeQuota(store, 2, now);
    const second = await checkAndConsumeQuota(store, 2, now);
    const third = await checkAndConsumeQuota(store, 2, now);
    expect([first.allowed, second.allowed, third.allowed]).toEqual([true, true, false]);
    expect(third.used).toBe(3);
  });

  it('resets on a new UTC day', async () => {
    const store = createMemoryStore();
    let t = Date.UTC(2026, 0, 1, 10);
    const now = () => t;
    await checkAndConsumeQuota(store, 1, now);
    expect((await checkAndConsumeQuota(store, 1, now)).allowed).toBe(false);
    t = Date.UTC(2026, 0, 2, 10);
    expect((await checkAndConsumeQuota(store, 1, now)).allowed).toBe(true);
  });

  it('fails open without a store', async () => {
    expect(await checkAndConsumeQuota(null, 1)).toMatchObject({ allowed: true, degraded: true });
  });
});

describe('stampede lock', () => {
  it('is exclusive until released and expires', async () => {
    const store = createMemoryStore();
    expect(await acquireFetchLock(store, 'X', 10)).toBe(true);
    expect(await acquireFetchLock(store, 'X', 10)).toBe(false);
    await releaseFetchLock(store, 'X');
    expect(await acquireFetchLock(store, 'X', 10)).toBe(true);
  });

  it('expires by TTL', async () => {
    const c = clock();
    const store = createMemoryStore(c.now);
    expect(await acquireFetchLock(store, 'Y', 10)).toBe(true);
    c.advance(11_000);
    expect(await acquireFetchLock(store, 'Y', 10)).toBe(true);
  });
});
