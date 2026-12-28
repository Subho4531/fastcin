import { useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { FILESURE_CIN } from '@/data/sampleBatch';
import { cn } from '@/lib/utils';
import type { ParseResult } from '@/core/types';
import { decomposeIdentifier } from '@/utils/cinSegments';

const SEVERITY_LABEL = {
  ERROR: { label: 'Error', className: 'text-[#9b2642]' },
  WARNING: { label: 'Warning', className: 'text-[#8a4b08]' },
  INFO: { label: 'Note', className: 'text-[#5f5d59]' },
} as const;

/**
 * Expanded row drawer rendered as a flat architectural drafting ruler
 * matching the minimalist paper template (no nested boxes).
 */
export function RowDetail({ result, className }: { result: ParseResult; className?: string }) {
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
        'flex flex-col gap-4 border-t border-black/10 bg-[#f4f4f2] px-4 py-4 sm:px-6',
        className,
      )}
    >
      {segments.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[12px] font-medium text-[#5f5d59]">Segment breakdown</p>
            {isFileSure && (
              <span className="rounded-[4px] border border-[#e2bfc8] bg-[#f7ecef] px-1.5 py-0.5 text-[11px] font-medium text-[#9b2642]">
                FileSure CIN
              </span>
            )}
          </div>
          <div
            className={cn(
              'grid gap-3',
              isShort
                ? 'grid-cols-2 sm:grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
            )}
          >
            {segments.map((seg, index) => {
              const isErr = seg.issueSeverity === 'ERROR';
              const isWarn = seg.issueSeverity === 'WARNING';
              const isAccent = !isErr && !isWarn && index % 2 === 0;
              return (
                <div
                  key={seg.id}
                  className={cn(
                    'flex min-w-0 flex-col gap-0.5 border-t-2 pt-2',
                    isErr
                      ? 'border-[#9b2642]'
                      : isWarn
                        ? 'border-[#c46214]'
                        : isAccent
                          ? 'border-[#1e1e1e]'
                          : 'border-black/22',
                  )}
                >
                  <span
                    className={cn(
                      'font-mono text-[16px] font-semibold break-words',
                      isErr ? 'text-[#9b2642]' : isWarn ? 'text-[#8a4b08]' : 'text-[#1e1e1e]',
                    )}
                  >
                    {seg.chars}
                  </span>
                  <span className="text-[12px] font-medium text-[#1e1e1e]">{seg.label}</span>
                  <span className="text-[11.5px] text-[#5f5d59]">{seg.detail}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {rawChanged && (
        <p className="border-t border-black/10 pt-3 text-[12.5px] text-[#5f5d59]">
          Normalized from <span className="font-mono text-[#1e1e1e]">{result.raw}</span> to{' '}
          <span className="font-mono font-medium text-[#1e1e1e]">{result.value}</span>
        </p>
      )}

      {result.issues.length > 0 && (
        <ul className="grid gap-1.5 border-t border-black/10 pt-3">
          {result.issues.map((issue, index) => {
            const meta = SEVERITY_LABEL[issue.severity];
            return (
              <li
                key={`${issue.segment}-${issue.span[0]}-${index}`}
                className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-[12.5px] text-[#1e1e1e]"
              >
                <span className="font-mono text-[11px] font-medium text-[#5f5d59]">
                  {issue.segment}
                </span>
                <span className={cn('font-medium', meta.className)}>{meta.label}</span>
                <span className="text-[#474643]">{issue.message}</span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-3 text-[12px] text-[#5f5d59]">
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
