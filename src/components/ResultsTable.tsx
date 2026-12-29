import { useCallback, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ChevronRight } from 'lucide-react';

import { HighlightedCode } from '@/components/HighlightedCode';
import { RowDetail } from '@/components/RowDetail';
import type { RegistryData } from '@/components/VerifyRegistryButton';
import { StatusPill } from '@/components/StatusPill';
import { Table, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FILESURE_CIN } from '@/data/sampleBatch';
import { cn } from '@/lib/utils';
import type { ParseResult } from '@/core/types';

const orDash = (value: string | null) => (value === null || value === 'Unknown' ? '—' : value);
const ROW_HEIGHT_ESTIMATE = 52;

function getPrimaryIssue(result: ParseResult) {
  const errors = result.issues.filter((i) => i.severity === 'ERROR');
  if (errors.length > 0) return { issue: errors[0]!, extra: errors.length - 1 };
  const warnings = result.issues.filter((i) => i.severity === 'WARNING');
  if (warnings.length > 0) return { issue: warnings[0]!, extra: warnings.length - 1 };
  return null;
}

/** Desktop & tablet (≥ 768px) virtualized ledger on the frosted results sheet. */
export function ResultsTable({
  results,
  registry,
}: {
  results: ParseResult[];
  registry?: Map<string, RegistryData>;
}) {
  const [openKeys, setOpenKeys] = useState<Set<string>>(() => new Set());
  const scrollRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: results.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT_ESTIMATE,
    overscan: 10,
  });

  const toggleKey = useCallback((rowKey: string) => {
    setOpenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) next.delete(rowKey);
      else next.add(rowKey);
      return next;
    });
  }, []);

  const items = virtualizer.getVirtualItems();
  const paddingTop = items.length > 0 ? items[0]!.start : 0;
  const paddingBottom =
    items.length > 0 ? virtualizer.getTotalSize() - items[items.length - 1]!.end : 0;

  return (
    <div
      ref={scrollRef}
      className="hidden max-h-[min(68vh,720px)] overflow-auto md:block"
      data-slot="results-table"
    >
      <Table bare className="min-w-[920px]">
        <colgroup>
          <col className="w-[290px]" />
          <col className="w-[126px]" />
          <col className="w-[126px]" />
          <col className="w-[98px]" />
          <col className="w-[196px]" />
          <col className="w-[106px]" />
          <col />
          <col className="w-[46px]" />
        </colgroup>
        <TableHeader className="sticky top-0 z-10">
          <TableRow>
            <TableHead>Identifier</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Entity</TableHead>
            <TableHead>Listing</TableHead>
            <TableHead>State and ROC</TableHead>
            <TableHead>Year</TableHead>
            <TableHead>Company type</TableHead>
            <TableHead className="text-center">
              <span className="sr-only">Expand</span>
            </TableHead>
          </TableRow>
        </TableHeader>

        {paddingTop > 0 && (
          <tbody aria-hidden="true">
            <tr>
              <td colSpan={8} style={{ height: paddingTop, padding: 0, border: 0 }} />
            </tr>
          </tbody>
        )}

        {items.map((virtualRow) => {
          const result = results[virtualRow.index];
          if (!result) return null;
          const rowKey = `${result.line}:${result.value}`;
          const isOpen = openKeys.has(rowKey);
          const detailId = `row-detail-${result.line}`;
          const primaryIssue = getPrimaryIssue(result);
          const isFileSure = result.value === FILESURE_CIN;

          return (
            <tbody key={rowKey} data-index={virtualRow.index} ref={virtualizer.measureElement}>
              <TableRow
                onClick={() => toggleKey(rowKey)}
                className={cn(
                  'cursor-pointer transition-colors duration-100',
                  isOpen ? 'bg-[#f6f5f2]' : 'bg-white/55 hover:bg-white/85',
                )}
              >
                <TableCell className="align-top">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="w-5 shrink-0 font-mono text-[11.5px] tabular-nums text-copy">
                        {result.line}
                      </span>
                      <span className="text-[13.5px] font-medium tracking-[0.015em] whitespace-nowrap text-ink">
                        <HighlightedCode value={result.value} issues={result.issues} />
                      </span>
                      {isFileSure && (
                        <span className="rounded-[5px] border border-crimson-border bg-crimson-soft px-1.5 py-0.5 text-[10.5px] leading-none font-medium text-crimson-deep">
                          FileSure
                        </span>
                      )}
                    </div>
                    {primaryIssue && (
                      <p
                        className={cn(
                          'pl-[28px] text-[12px] leading-snug whitespace-normal',
                          primaryIssue.issue.severity === 'ERROR' ? 'text-invalid' : 'text-warning',
                        )}
                      >
                        {primaryIssue.issue.message}
                        {primaryIssue.extra > 0 && (
                          <span className="ml-1 font-medium">(+{primaryIssue.extra} more)</span>
                        )}
                      </p>
                    )}
                  </div>
                </TableCell>
                <TableCell className="align-top">
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <StatusPill
                      status={result.status}
                      registryStatus={registry?.get(result.value)?.status}
                      size="sm"
                    />
                    {result.duplicateOf !== null && (
                      <span className="rounded-[5px] border border-neutral-border bg-neutral-soft px-1.5 py-0.5 text-[10.5px] leading-none font-medium text-copy">
                        Dup L{result.duplicateOf}
                      </span>
                    )}
                  </span>
                </TableCell>
                <TableCell className="align-top text-[13px] text-ink">
                  {result.entityKind}
                </TableCell>
                <TableCell className="align-top text-[13px] text-copy">
                  {result.listingStatus ?? '—'}
                </TableCell>
                <TableCell
                  className={cn(
                    'align-top text-[13px]',
                    result.state === null ? 'text-copy italic' : 'text-ink',
                  )}
                >
                  {result.stateDisplay}
                </TableCell>
                <TableCell
                  className={cn(
                    'align-top text-[13px] tabular-nums',
                    result.year !== null ? 'font-mono text-ink' : 'text-copy italic',
                  )}
                >
                  {orDash(result.yearDisplay)}
                </TableCell>
                <TableCell className="align-top text-[13px] text-ink">
                  {result.companyType ?? '—'}
                </TableCell>
                <TableCell className="px-2 text-center align-top">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={detailId}
                    aria-label={`${isOpen ? 'Collapse' : 'Expand'} segments for ${result.value}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleKey(rowKey);
                    }}
                    className="inline-grid size-9 cursor-pointer place-items-center rounded-full text-copy transition-[background-color,color,transform] duration-150 ease-out hover:bg-black/6 hover:text-ink active:scale-95"
                  >
                    <ChevronRight
                      aria-hidden="true"
                      className={cn(
                        'size-4 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
                        isOpen && 'rotate-90 text-ink',
                      )}
                    />
                  </button>
                </TableCell>
              </TableRow>

              {isOpen && (
                <TableRow id={detailId} className="bg-[#efedea]">
                  <TableCell colSpan={8} className="h-auto p-0 whitespace-normal">
                    <RowDetail result={result} registry={registry?.get(result.value)} />
                  </TableCell>
                </TableRow>
              )}
            </tbody>
          );
        })}

        {paddingBottom > 0 && (
          <tbody aria-hidden="true">
            <tr>
              <td colSpan={8} style={{ height: paddingBottom, padding: 0, border: 0 }} />
            </tr>
          </tbody>
        )}
      </Table>
    </div>
  );
}
