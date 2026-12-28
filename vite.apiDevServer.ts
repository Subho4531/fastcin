/**
 * Dev-to-prod parity for the API.
 *
 * Production serves `/api/v1/*` from Vercel functions (`api/v1/*.ts`), which the
 * Vite dev server knows nothing about — without this the UI's "Verify live
 * registry" call 404s and always shows "Registry check unavailable".
 *
 * The plugin mounts the same Elysia app in dev via middleware. When Upstash env
 * vars are absent it uses the in-memory store, so enrichment is exercised
 * end-to-end locally without secrets.
 */
import type { Plugin, ViteDevServer } from 'vite';
import { createApp } from './src/server/app';
import { createMemoryStore, createStoreFromEnv } from './src/server/redis';

interface DevRequest {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  on(event: 'data' | 'end' | 'error', listener: (chunk?: unknown) => void): void;
}

interface DevResponse {
  statusCode: number;
  setHeader(name: string, value: string | string[]): void;
  end(body?: string | Uint8Array): void;
}

function readBody(req: DevRequest): Promise<string | undefined> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    req.on('data', (chunk) => chunks.push(chunk as Uint8Array));
    req.on('end', () =>
      resolve(chunks.length > 0 ? Buffer.concat(chunks).toString('utf8') : undefined),
    );
    req.on('error', reject);
  });
}

export function apiDevServer(): Plugin {
  return {
    name: 'fastcin-api-dev',
    configureServer(server: ViteDevServer) {
      const store = createStoreFromEnv() ?? createMemoryStore();
      const app = createApp({ store });
      if (store.kind === 'memory') {
        server.config.logger.info(
          '[fastcin-api-dev] Upstash env not set — enrichment uses an in-memory store.',
        );
      }

      server.middlewares.use('/api', (rawReq, rawRes) => {
        const req = rawReq as unknown as DevRequest;
        const res = rawRes as unknown as DevResponse;

        void (async () => {
          try {
            const target = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
            // The Elysia app is mounted at /api/v1; strip the middleware prefix.
            const path = `/api/v1${target.pathname.startsWith('/v1') ? target.pathname.slice(3) : target.pathname}`;
            const headers = new Headers();
            for (const [name, value] of Object.entries(req.headers)) {
              if (value === undefined) continue;
              headers.set(name, Array.isArray(value) ? value.join(', ') : value);
            }
            const method = (req.method ?? 'GET').toUpperCase();
            const hasBody = method !== 'GET' && method !== 'HEAD';
            const request = new Request(`${target.origin}${path}${target.search}`, {
              method,
              headers,
              body: hasBody ? await readBody(req) : undefined,
            });

            const response = await app.handle(request);
            res.statusCode = response.status;
            response.headers.forEach((value, name) => res.setHeader(name, value));
            res.end(new Uint8Array(await response.arrayBuffer()));
          } catch (error) {
            res.statusCode = 500;
            res.setHeader('content-type', 'application/json');
            res.end(
              JSON.stringify({
                error: 'INTERNAL',
                message: error instanceof Error ? error.message : 'Unexpected dev server error.',
              }),
            );
          }
        })();
      });
    },
  };
}
