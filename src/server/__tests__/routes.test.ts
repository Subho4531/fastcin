import { describe, expect, it } from 'vitest';
import { parseBatch } from '../../core';
import { MAX_ENRICH_IDS } from '../app';
import { createMemoryStore } from '../redis';
import { fakeAdapter, get, makeApp, post } from './helpers';

describe('GET /api/v1/health', () => {
  it('reports redis connectivity', async () => {
    const { app } = makeApp();
    const { status, json } = await get(app, '/health');
    expect(status).toBe(200);
    expect(json).toEqual({ ok: true, redis: true });
  });

  it('reports redis=false when not configured', async () => {
    const { app } = makeApp({ store: null });
    expect((await get(app, '/health')).json).toEqual({ ok: true, redis: false });
  });
});

describe('POST /api/v1/validate', () => {
  it('matches parseBatch output exactly', async () => {
    const { app } = makeApp();
    const ids = ['L17110MH1973PLC019786', 'AAA-1234', 'U74999MH2020PTC12345', '  cin: aaa\u20131234 '];
    const { status, json } = await post(app, '/validate', { ids });
    expect(status).toBe(200);
    expect(json).toEqual(JSON.parse(JSON.stringify(parseBatch(ids.join('\n')))));
  });

  it('rejects a non-array body', async () => {
    const { app } = makeApp();
    const { status } = await post(app, '/validate', { ids: 'L17110MH1973PLC019786' });
    expect(status).toBe(400);
  });

  it('rejects an empty body', async () => {
    const { app } = makeApp();
    const { status } = await post(app, '/validate', { ids: [] });
    expect(status).toBe(400);
  });

  it('sets rate-limit headers and 429s past 60/min', async () => {
    const { app } = makeApp();
    let last = await post(app, '/validate', { ids: ['AAA-1234'] });
    expect(last.response.headers.get('x-ratelimit-remaining')).toBeTruthy();
    for (let i = 0; i < 60; i += 1) last = await post(app, '/validate', { ids: ['AAA-1234'] });
    expect(last.status).toBe(429);
    expect(last.response.headers.get('retry-after')).toBeTruthy();
  });

  it('rate-limits per IP', async () => {
    const { app } = makeApp();
    for (let i = 0; i < 60; i += 1) await post(app, '/validate', { ids: ['AAA-1234'] }, '9.9.9.9');
    expect((await post(app, '/validate', { ids: ['AAA-1234'] }, '9.9.9.9')).status).toBe(429);
    expect((await post(app, '/validate', { ids: ['AAA-1234'] }, '8.8.8.8')).status).toBe(200);
  });

  it('does not count duplicate ids against the limit differently', async () => {
    const { app } = makeApp();
    const { status, json } = await post(app, '/validate', { ids: ['AAA-1234', 'AAA-1234'] });
    expect(status).toBe(200);
    expect(json.summary.duplicates).toBe(1);
  });
});

describe('POST /api/v1/enrich', () => {
  it('enriches and reports cache hits/misses headers', async () => {
    const store = createMemoryStore();
    const adapter = fakeAdapter();
    const { app } = makeApp({ store, adapters: [adapter] });
    const first = await post(app, '/enrich', { ids: ['AAA-1234', 'BBB-5678'] });
    expect(first.status).toBe(200);
    expect(first.response.headers.get('x-cache-hits')).toBe('0');
    expect(first.response.headers.get('x-cache-misses')).toBe('2');

    const second = await post(app, '/enrich', { ids: ['AAA-1234', 'BBB-5678'] });
    expect(second.response.headers.get('x-cache-hits')).toBe('2');
    expect(second.response.headers.get('x-cache-misses')).toBe('0');
  });

  it('rejects more than 50 unique ids', async () => {
    const { app } = makeApp();
    const ids = Array.from({ length: MAX_ENRICH_IDS + 1 }, (_, i) => `AAA-${String(i).padStart(4, '0')}`);
    const { status, json } = await post(app, '/enrich', { ids });
    expect(status).toBe(400);
    expect(json.error).toBe('TOO_MANY_IDS');
  });

  it('counts only unique ids toward the cap', async () => {
    const store = createMemoryStore();
    const { app } = makeApp({ store, adapters: [fakeAdapter()] });
    const ids = Array.from({ length: MAX_ENRICH_IDS + 5 }, () => 'AAA-1234');
    expect((await post(app, '/enrich', { ids })).status).toBe(200);
  });

  it('degrades gracefully without redis', async () => {
    const { app } = makeApp({ store: null });
    const { status, json } = await post(app, '/enrich', { ids: ['AAA-1234'] });
    expect(status).toBe(200);
    expect(json.degraded).toBe(true);
    expect(json.records[0].status).toBe('UNAVAILABLE');
  });

  it('returns the fallback message when the quota is exhausted', async () => {
    const store = createMemoryStore();
    const { app } = makeApp({ store, adapters: [fakeAdapter(() => 'throw')], dailyQuota: 1 });
    const { json } = await post(app, '/enrich', { ids: ['AAA-1234', 'BBB-5678'] });
    expect(json.quotaExceeded).toBe(true);
    expect(json.fallback).toMatch(/Registry check unavailable/);
  });

  it('429s past 30/min', async () => {
    const store = createMemoryStore();
    const { app } = makeApp({ store, adapters: [fakeAdapter()] });
    let last = await post(app, '/enrich', { ids: ['AAA-1234'] });
    for (let i = 0; i < 30; i += 1) last = await post(app, '/enrich', { ids: ['AAA-1234'] });
    expect(last.status).toBe(429);
  });
});
