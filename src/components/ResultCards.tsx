import { useState } from 'react';

import { HighlightedCode } from '@/components/HighlightedCode';
import { RowDetail } from '@/components/RowDetail';
import { StatusPill } from '@/components/StatusPill';
import { FILESURE_CIN } from '@/data/sampleBatch';
import { cn } from '@/lib/utils';
import type { ParseResult } from '@/core/types';

function getPrimaryIssue(result: ParseResult) {
  const errors = result.issues.filter((i) => i.severity === 'ERROR');
  if (errors.length > 0) return { issue: errors[0]!, extra: errors.length - 1 };
  const warnings = result.issues.filter((i) => i.severity === 'WARNING');
  if (warnings.length > 0) return { issue: warnings[0]!, extra: warnings.length - 1 };
  return null;
}

function ResultCard({ result }: { result: ParseResult }) {
  const [open, setOpen] = useState(false);
  const detailId = `card-detail-${result.line}`;
  const primaryIssue = getPrimaryIssue(result);
  const isFileSure = result.value === FILESURE_CIN;

  return (
    <li className="border-b border-black/12 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={detailId}
        className="block w-full cursor-pointer px-4 py-4 text-left hover:bg-[#f8f8f6] focus-visible:ring-2 focus-visible:ring-[#9b2642] focus-visible:ring-inset"
      >
        <span className="flex items-start justify-between gap-2.5">
          <span className="min-w-0">
            <span className="text-[13.5px] font-medium tracking-[0.015em] break-all text-[#1e1e1e]">
              <HighlightedCode value={result.value} issues={result.issues} />
            </span>
            {isFileSure && (
              <span className="ml-2 inline-block rounded-[4px] border border-[#e2bfc8] bg-[#f7ecef] px-1.5 py-0.5 text-[10.5px] leading-none font-medium text-[#9b2642]">
                FileSure
              </span>
            )}
          </span>
          <StatusPill status={result.status} size="sm" className="shrink-0" />
        </span>

        {primaryIssue && (
          <span
            className={cn(
              'mt-2 block text-[12.5px] leading-snug',
              primaryIssue.issue.severity === 'ERROR' ? 'text-[#9b2642]' : 'text-[#8a4b08]',
            )}
          >
            {primaryIssue.issue.message}
            {primaryIssue.extra > 0 && (
              <span className="ml-1 font-medium">(+{primaryIssue.extra} more)</span>
            )}
          </span>
        )}

        <span className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-black/10 pt-2.5">
          <span className="min-w-0">
            <span className="block text-[11px] text-[#5f5d59]">Entity</span>
            <span className="block text-[13px] break-words text-[#1e1e1e]">{result.entityKind}</span>
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] text-[#5f5d59]">Listing</span>
            <span className="block text-[13px] break-words text-[#474643]">
              {result.listingStatus ?? '—'}
            </span>
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] text-[#5f5d59]">State and ROC</span>
            <span
              className={cn(
                'block text-[13px] break-words',
                result.state === null ? 'text-[#5f5d59] italic' : 'text-[#1e1e1e]',
              )}
            >
              {result.stateDisplay}
            </span>
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] text-[#5f5d59]">Year</span>
            <span
              className={cn(
                'block text-[13px] tabular-nums break-words',
                result.year !== null ? 'font-mono text-[#1e1e1e]' : 'text-[#5f5d59] italic',
              )}
            >
              {result.yearDisplay === 'Unknown' ? '—' : result.yearDisplay}
            </span>
          </span>
          <span className="col-span-2 min-w-0">
            <span className="block text-[11px] text-[#5f5d59]">Company type</span>
            <span className="block text-[13px] break-words text-[#1e1e1e]">
              {result.companyType ?? '—'}
            </span>
          </span>
        </span>
      </button>

      {open && (
        <div id={detailId}>
          <RowDetail result={result} />
        </div>
      )}
    </li>
  );
}

/** Mobile (< 768px) stacked cards — zero horizontal overflow at 375px+. */
export function ResultCards({ results }: { results: ParseResult[] }) {
  return (
    <ul className="md:hidden">
      {results.map((result) => (
        <ResultCard key={`${result.line}:${result.value}`} result={result} />
      ))}
    </ul>
  );
}
