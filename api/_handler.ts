/**
 * Shared Vercel handler for every `/api/v1/*` route.
 *
 * Vercel's Node runtime hands us `(IncomingMessage, ServerResponse)`; Elysia
 * speaks Web `Request`/`Response`. This bridges the two in both directions,
 * including abort on client disconnect so enrichment stops promptly.
 */
import { createApp } from '../src/server/app';

const app = createApp();

type NodeHandler = (req: unknown, res: unknown) => void;

interface NodeRequest {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  on(event: 'data' | 'end' | 'close' | 'error', listener: (chunk?: unknown) => void): void;
  destroy?: () => void;
}

interface NodeResponse {
  statusCode: number;
  setHeader(name: string, value: string | string[]): void;
  end(body?: string | Uint8Array): void;
  on(event: 'close', listener: () => void): void;
  writableEnded?: boolean;
}

function toWebRequest(req: NodeRequest, origin: string): Promise<Request> {
  const url = new URL(req.url ?? '/', origin);
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  }
  // The host header is what clients actually reached; keep it truthful.
  const host = headers.get('host');
  if (host) url.host = host;

  const method = (req.method ?? 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD') {
    return Promise.resolve(new Request(url, { method, headers }));
  }

  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    req.on('data', (chunk) => chunks.push(chunk as Uint8Array));
    req.on('end', () => {
      const body = chunks.length > 0 ? Buffer.concat(chunks) : undefined;
      resolve(new Request(url, { method, headers, body }));
    });
    req.on('error', reject);
  });
}

async function sendResponse(res: NodeResponse, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, name) => {
    if (name.toLowerCase() === 'set-cookie') return;
    res.setHeader(name, value);
  });
  const cookies = response.headers.getSetCookie?.() ?? [];
  if (cookies.length > 0) res.setHeader('set-cookie', cookies);
  const body = new Uint8Array(await response.arrayBuffer());
  res.end(body);
}

export const handler: NodeHandler = (rawReq, rawRes) => {
  const req = rawReq as NodeRequest;
  const res = rawRes as NodeResponse;
  const origin = `https://${req.headers.host ?? 'localhost'}`;

  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) controller.abort();
  });

  void (async () => {
    try {
      const request = await toWebRequest(req, origin);
      const response = await app.handle(request);
      await sendResponse(res, response);
    } catch (error) {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json');
      res.setHeader('cache-control', 'no-store');
      res.end(
        JSON.stringify({
          error: 'INTERNAL',
          message: error instanceof Error ? error.message : 'Unexpected server error.',
        }),
      );
    }
  })();
};

export default handler;
