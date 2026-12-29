import { useEffect, useState } from 'react';
import { LoaderCircle, ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ParseResult } from '@/core/types';

type Phase =
  | { kind: 'idle' }
  | { kind: 'loading'; done: number; total: number }
  | { kind: 'unavailable' }
  | { kind: 'limited'; remaining: string | null }
  | { kind: 'done'; hits: number; misses: number; found: number; notFound: number; unavailable: number };

const CHUNK = 50;

interface EnrichRecord {
  id: string;
  status?: 'FOUND' | 'NOT_FOUND' | 'UNAVAILABLE';
  name?: string | null;
  companyType?: string | null;
  statusText?: string | null;
  incorporationDate?: string | null;
  source?: string | null;
  fetchedAt?: string | null;
}

interface EnrichResponse {
  hits?: number;
  misses?: number;
  degraded?: boolean;
  records?: EnrichRecord[];
}

export type RegistryData = EnrichRecord;

/**
 * Optional Phase-2 action. Calls `/api/v1/enrich` in chunks of ≤ 50 unique valid
 * IDs and fails open: structural results remain on screen whatever happens.
 */
export function VerifyRegistryButton({
  results,
  onEnriched,
}: {
  results: ParseResult[];
  /** Registry records by identifier, passed up so rows can show live data. */
  onEnriched?: (records: Map<string, RegistryData>) => void;
}) {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });

  const candidates = Array.from(
    new Set(
      results
        .filter((r) => r.status !== 'Invalid' && r.entityKind !== 'Unknown')
        .map((r) => r.value),
    ),
  );
  const candidateKey = candidates.join(',');
  useEffect(() => {
    setPhase({ kind: 'idle' });
    onEnriched?.(new Map());
    // Reset the live overlay whenever the candidate set changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateKey]);

  const disabled = candidates.length === 0 || phase.kind === 'loading';

  const statusText =
    phase.kind === 'idle' && candidates.length > 0
      ? `${candidates.length} pattern-valid unique ${candidates.length === 1 ? 'ID' : 'IDs'} ready — existence not yet checked`
      : phase.kind === 'loading'
        ? 'Contacting registry cache…'
        : phase.kind === 'unavailable'
          ? 'Registry check unavailable — showing structural decode'
          : phase.kind === 'limited'
            ? `Rate-limited${phase.remaining ? ` (${phase.remaining} left)` : ''} — showing structural decode`
            : phase.kind === 'done'
              ? `Registry: ${phase.found} found · ${phase.notFound} not found · ${phase.unavailable} unconfirmed (${phase.hits} cached, ${phase.misses} fetched)`
              : null;

  const run = async () => {
    const chunks: string[][] = [];
    for (let i = 0; i < candidates.length; i += CHUNK) chunks.push(candidates.slice(i, i + CHUNK));
    if (chunks.length === 0) return;

    const collected = new Map<string, RegistryData>();
    let hits = 0;
    let misses = 0;
    for (const [index, ids] of chunks.entries()) {
      setPhase({ kind: 'loading', done: index, total: chunks.length });
      try {
        const response = await fetch('/api/v1/enrich', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ids }),
        });

        if (response.status === 429) {
          setPhase({ kind: 'limited', remaining: response.headers.get('X-RateLimit-Remaining') });
          return;
        }
        if (!response.ok) {
          setPhase({ kind: 'unavailable' });
          return;
        }
        const body = (await response.json().catch(() => ({}))) as EnrichResponse;
        hits += body.hits ?? 0;
        misses += body.misses ?? 0;
        for (const record of body.records ?? []) {
          if (!record?.id) continue;
          collected.set(record.id, record);
        }
      } catch {
        setPhase({ kind: 'unavailable' });
        return;
      }
    }
    let found = 0;
    let notFound = 0;
    let unavailable = 0;
    for (const record of collected.values()) {
      if (record.status === 'FOUND') found += 1;
      else if (record.status === 'NOT_FOUND') notFound += 1;
      else unavailable += 1;
    }
    setPhase({ kind: 'done', hits, misses, found, notFound, unavailable });
    onEnriched?.(collected);
  };

  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
      {statusText && (
        <span
          role="status"
          className={cn(
            'min-w-0 text-[12px] leading-snug',
            phase.kind === 'unavailable' ||
            phase.kind === 'limited' ||
            (phase.kind === 'done' && (phase.notFound > 0 || phase.unavailable > 0))
              ? 'text-warning'
              : phase.kind === 'done'
                ? 'text-valid'
                : 'text-copy',
          )}
        >
          {statusText}
        </span>
      )}
      <Button
        variant="outline"
        size="sm"
        onClick={() => void run()}
        disabled={disabled}
        type="button"
        className="h-8 px-3 text-[12px]"
      >
        {phase.kind === 'loading' ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        ) : (
          <ShieldCheck aria-hidden="true" />
        )}
        {phase.kind === 'loading'
          ? `Checking ${phase.done + 1}/${phase.total}…`
          : 'Verify live registry'}
      </Button>
    </span>
  );
}
