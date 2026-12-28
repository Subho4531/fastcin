import { createApp, type AppOptions } from '../app';
import { createMemoryStore, type RedisStore } from '../redis';
import type { EnrichmentRecord, UpstreamAdapter } from '../enricher';

export function makeApp(options: Omit<AppOptions, 'store'> & { store?: RedisStore | null } = {}) {
  const store = 'store' in options ? options.store ?? null : createMemoryStore();
  return { app: createApp({ ...options, store }), store };
}

export async function post(app: ReturnType<typeof createApp>, path: string, body: unknown, ip = '1.2.3.4') {
  const response = await app.handle(
    new Request(`http://localhost/api/v1${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify(body),
    }),
  );
  const text = await response.text();
  return { response, status: response.status, json: text ? JSON.parse(text) : null };
}

export async function get(app: ReturnType<typeof createApp>, path: string) {
  const response = await app.handle(new Request(`http://localhost/api/v1${path}`));
  const text = await response.text();
  return { response, status: response.status, json: text ? JSON.parse(text) : null };
}

export function fakeAdapter(
  implementation: (id: string) => EnrichmentRecord | 'throw' = (id) => ({
    id,
    status: 'FOUND',
    name: `Company ${id}`,
    companyType: 'Private Limited',
    statusText: 'Active',
    incorporationDate: '2020-01-01',
    source: 'fake',
    fetchedAt: '2026-01-01T00:00:00.000Z',
  }),
): UpstreamAdapter & { calls: number } {
  const adapter = {
    name: 'fake',
    calls: 0,
    async fetch(id: string): Promise<EnrichmentRecord> {
      adapter.calls += 1;
      const result = implementation(id);
      if (result === 'throw') throw new Error('upstream down');
      return result;
    },
  };
  return adapter;
}
