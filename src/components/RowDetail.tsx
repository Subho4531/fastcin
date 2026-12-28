import { useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { FILESURE_CIN } from '@/data/sampleBatch';
import { cn } from '@/lib/utils';
import type { ParseResult } from '@/core/types';
import type { RegistryData } from '@/components/VerifyRegistryButton';
import { decomposeIdentifier, SEGMENT_TONE_CLASSES } from '@/utils/cinSegments';

const SEVERITY_LABEL = {
  ERROR: { label: 'Error', className: 'text-invalid' },
  WARNING: { label: 'Warning', className: 'text-warning' },
  INFO: { label: 'Note', className: 'text-copy' },
} as const;

const REGISTRY_STATUS: Record<string, { label: string; className: string }> = {
  FOUND: { label: 'Found', className: 'text-valid' },
  NOT_FOUND: { label: 'Not found', className: 'text-warning' },
  UNAVAILABLE: { label: 'Unavailable', className: 'text-copy' },
};

/** Live registry fields, shown only after a successful "Verify live registry" run. */
function RegistryPanel({ registry }: { registry: RegistryData }) {
  const status = REGISTRY_STATUS[registry.status ?? 'UNAVAILABLE'] ?? REGISTRY_STATUS.UNAVAILABLE!;
  const rows: Array<[string, string]> = [
    ['Registry status', status.label],
    ['Registered name', registry.name ?? '—'],
    ['Registry type', registry.companyType ?? '—'],
    ['Registry status text', registry.statusText ?? '—'],
    ['Incorporation date', registry.incorporationDate ?? '—'],
    ['Source', registry.source ?? '—'],
    ['Checked at', registry.fetchedAt ?? '—'],
  ];

  return (
    <div className="space-y-2 border-t border-black/8 pt-3" data-slot="registry-panel">
      <div className="flex flex-wrap items-center gap-2">
        <p className="m-0 text-[12px] font-medium text-copy">Live registry</p>
        <span
          className={cn(
            'rounded-full border border-black/10 px-2 py-0.5 text-[10.5px] font-medium',
            status.className,
          )}
        >
          {status.label}
        </span>
      </div>
      <dl className="m-0 grid grid-cols-[9.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 text-[12px]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="m-0 text-copy">{label}</dt>
            <dd className="m-0 font-mono text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Expanded row drawer: tinted segment chips with decoded labels, the issue list,
 * and a copy action. Rendered in the results table and the mobile cards.
 */
export function RowDetail({
  result,
  registry,
  className,
}: {
  result: ParseResult;
  registry?: RegistryData;
  className?: string;
}) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timerRef = useRef<number | null>(null);

  const segments = useMemo(() => decomposeIdentifier(result), [result]);
  const isFileSure = result.value === FILESURE_CIN;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const copyNormalized = async () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    try {
      await navigator.clipboard.writeText(result.value);
      setCopyState('copied');
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = result.value;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(helper);
        setCopyState(ok ? 'copied' : 'failed');
      } catch {
        setCopyState('failed');
      }
    }
    timerRef.current = window.setTimeout(() => setCopyState('idle'), 2000);
  };

  const rawChanged = result.raw.trim() !== result.value;
  const isShort = segments.length < 6;

  return (
    <div
      className={cn(
        'flex flex-col gap-4 border-t border-black/8 bg-[#efedea] px-4 py-4 sm:px-6',
        className,
      )}
    >
      {segments.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="m-0 text-[12px] font-medium text-copy">Segment breakdown</p>
            {isFileSure && (
              <span className="rounded-[5px] border border-crimson-border bg-crimson-soft px-1.5 py-0.5 text-[10.5px] leading-none font-medium text-crimson-deep">
                FileSure CIN
              </span>
            )}
          </div>
          <div
            className={cn(
              'grid gap-x-3 gap-y-4',
              isShort
                ? 'grid-cols-2 sm:grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
            )}
          >
            {segments.map((seg) => (
              <div key={seg.id} className="flex min-w-0 flex-col items-start gap-1.5">
                <span
                  title={`${seg.label} (${seg.positions}): ${seg.detail}`}
                  className={cn(
                    'inline-flex h-8 max-w-full items-center justify-center rounded-[8px] border px-2 font-mono text-[13.5px] font-semibold tracking-[0.03em]',
                    SEGMENT_TONE_CLASSES[seg.tone],
                  )}
                >
                  {seg.chars}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[11.5px] leading-tight font-semibold text-ink">
                    {seg.label}
                  </span>
                  <span className="text-[11px] leading-snug break-words text-copy">
                    {seg.detail}
                  </span>
                  <span className="font-mono text-[10.5px] leading-none text-[#77746f]">
                    {seg.positions}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {rawChanged && (
        <p className="m-0 border-t border-black/8 pt-3 text-[12.5px] text-copy">
          Normalized from <span className="font-mono text-ink">{result.raw}</span> to{' '}
          <span className="font-mono font-medium text-ink">{result.value}</span>
        </p>
      )}

      {registry && <RegistryPanel registry={registry} />}

      {result.issues.length > 0 && (
        <ul className="m-0 grid list-none gap-1.5 border-t border-black/8 p-0 pt-3">
          {result.issues.map((issue, index) => {
            const meta = SEVERITY_LABEL[issue.severity];
            return (
              <li
                key={`${issue.segment}-${issue.span[0]}-${index}`}
                className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-[12.5px] text-ink"
              >
                <span className="font-mono text-[11px] font-medium text-copy">
                  {issue.segment}
                </span>
                <span className={cn('font-medium', meta.className)}>{meta.label}</span>
                <span className="text-copy">{issue.message}</span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/8 pt-3 text-[12px] text-copy">
        <span className="font-mono tabular-nums">
          Line {result.line}, {result.value.length} chars
          {result.duplicateOf !== null ? `, duplicate of line ${result.duplicateOf}` : ''}
        </span>
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={() => void copyNormalized()}
          aria-live="polite"
          className="h-8 px-3 text-[12px]"
        >
          {copyState === 'copied'
            ? 'Copied identifier'
            : copyState === 'failed'
              ? 'Copy blocked'
              : 'Copy identifier'}
        </Button>
      </div>
    </div>
  );
}
