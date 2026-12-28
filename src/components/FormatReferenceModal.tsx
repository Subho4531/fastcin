import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';

import type { ReferenceTab } from '@/components/CapabilityCards';
import { SegmentBreakdown } from '@/components/SegmentBreakdown';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { COMPANY_TYPES } from '@/core/registries/companyTypes';
import { ROC_CODES } from '@/core/registries/rocCodes';
import { cn } from '@/lib/utils';
import { EXAMPLE_CIN_SEGMENTS } from '@/utils/cinSegments';

const TOTAL_ROC_CODES = Object.keys(ROC_CODES).length;
const TOTAL_STATES = new Set(Object.values(ROC_CODES).map((entry) => entry.state)).size;
const TOTAL_COMPANY_TYPES = Object.keys(COMPANY_TYPES).length;

const FEB_2026_CODES = new Set(['DC', 'UW', 'MR', 'ME', 'WR']);
const MCA_SPECIFIC_CODES = new Set(['PN', 'TZ', 'LH']);
const LEGACY_PAIR_CODES = new Set(['CG', 'CT', 'OD', 'OR', 'TG', 'TS', 'UR', 'UT']);

type RocFilter = 'all' | 'feb2026' | 'legacy' | 'mca';

interface FormatReferenceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Controlled tab so flags can deep-link into a specific section. */
  tab: ReferenceTab;
  onTabChange: (tab: ReferenceTab) => void;
}

/** Accessible native `<dialog>` cheat sheet in the frosted paper material. */
export function FormatReferenceModal({
  open,
  onOpenChange,
  tab,
  onTabChange,
}: FormatReferenceModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [rocFilter, setRocFilter] = useState<RocFilter>('all');
  const [rocQuery, setRocQuery] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const rocEntries = useMemo(() => {
    const needle = rocQuery.trim().toLowerCase();
    return Object.entries(ROC_CODES).filter(([code, entry]) => {
      if (rocFilter === 'feb2026' && !FEB_2026_CODES.has(code)) return false;
      if (rocFilter === 'legacy' && !LEGACY_PAIR_CODES.has(code)) return false;
      if (rocFilter === 'mca' && !MCA_SPECIFIC_CODES.has(code)) return false;
      if (needle === '') return true;
      return (
        code.toLowerCase().includes(needle) ||
        entry.state.toLowerCase().includes(needle) ||
        entry.roc.toLowerCase().includes(needle)
      );
    });
  }, [rocFilter, rocQuery]);

  const typeEntries = useMemo(() => Object.entries(COMPANY_TYPES), []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="format-ref-title"
      onClose={() => onOpenChange(false)}
      onClick={(event) => {
        if (event.target === dialogRef.current) onOpenChange(false);
      }}
      className="fastcin-dialog m-auto max-h-[88dvh] w-[min(92vw,760px)] overflow-hidden text-ink"
    >
      <div className="flex max-h-[88dvh] flex-col">
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="format-ref-title"
              className="m-0 text-[20px] leading-tight font-semibold tracking-[-0.025em] text-ink"
            >
              Format guide
            </h2>
            <p className="mt-1 text-[12.5px] leading-snug text-copy">
              {TOTAL_ROC_CODES} ROC codes across {TOTAL_STATES} states &amp; UTs, and{' '}
              {TOTAL_COMPANY_TYPES} company-type codes sourced from the parser registries.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close format guide"
            className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-black/10 bg-white/70 text-copy transition-[background-color,color,transform] duration-150 ease-out hover:bg-white hover:text-ink active:scale-95"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <Tabs
          value={tab}
          onValueChange={(value) => onTabChange(value as ReferenceTab)}
          className="flex min-h-0 flex-1 flex-col gap-0"
        >
          <div className="border-b border-black/8 px-4 pb-3 sm:px-6">
            <TabsList className="h-auto max-w-full flex-wrap justify-start">
              <TabsTrigger value="anatomy" className="h-8 px-3.5 text-[12.5px]">
                Anatomy
              </TabsTrigger>
              <TabsTrigger value="roc" className="h-8 px-3.5 text-[12.5px]">
                ROC codes
                <span className="font-mono text-[11px] opacity-65">{TOTAL_ROC_CODES}</span>
              </TabsTrigger>
              <TabsTrigger value="types" className="h-8 px-3.5 text-[12.5px]">
                Company types
                <span className="font-mono text-[11px] opacity-65">{TOTAL_COMPANY_TYPES}</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-6 sm:px-6">
            <TabsContent value="anatomy" className="mt-0 space-y-5">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="m-0 text-[14px] font-semibold tracking-[-0.01em] text-ink">
                    Corporate Identity Number (CIN) — 21 characters
                  </h3>
                  <span className="font-mono text-[12px] text-copy">L17110MH1973PLC019786</span>
                </div>
                <div className="mt-3 rounded-[16px] border border-black/8 bg-white/70 p-4">
                  <SegmentBreakdown segments={EXAMPLE_CIN_SEGMENTS} />
                </div>
                <ul className="mt-3.5 grid gap-2 text-[12.5px] leading-relaxed text-copy sm:grid-cols-2">
                  <li>
                    <strong className="font-semibold text-ink">Cross-field check:</strong> listed
                    OPC is invalid; OPC prior to 2013 fails the Companies Act, 2013 rule.
                  </li>
                  <li>
                    <strong className="font-semibold text-ink">Debt-listed warning:</strong>{' '}
                    <span className="font-mono">L + PTC</span> is flagged as uncommon.
                  </li>
                  <li>
                    <strong className="font-semibold text-ink">OCR hints:</strong> common digit
                    swaps like <span className="font-mono">O ↔ 0</span>,{' '}
                    <span className="font-mono">I ↔ 1</span>, <span className="font-mono">B ↔ 8</span>{' '}
                    are detected in numeric fields.
                  </li>
                  <li>
                    <strong className="font-semibold text-ink">Feb 2026 ROCs:</strong>{' '}
                    <span className="font-mono">DC, UW, MR, ME, WR</span> are supported.
                  </li>
                </ul>
              </div>

              <div className="grid gap-3 border-t border-black/8 pt-4 sm:grid-cols-2">
                <div className="rounded-[16px] border border-black/8 bg-white/65 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="m-0 text-[13.5px] font-semibold text-ink">LLPIN</h3>
                    <span className="rounded-[8px] border border-black/8 bg-[#f1f0ed] px-2 py-1 font-mono text-[12px] font-medium text-ink">
                      AAA-1234
                    </span>
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-copy">
                    3 letters, hyphen, and 4 digits. Does not encode state, ROC, or incorporation
                    year.
                  </p>
                </div>

                <div className="rounded-[16px] border border-black/8 bg-white/65 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="m-0 text-[13.5px] font-semibold text-ink">FCRN</h3>
                    <span className="rounded-[8px] border border-black/8 bg-[#f1f0ed] px-2 py-1 font-mono text-[12px] font-medium text-ink">
                      F12345
                    </span>
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-copy">
                    Foreign Company Registration Number (<span className="font-mono">F</span> + 5
                    digits). State, ROC, and year are not encoded.
                  </p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="roc" className="mt-0 space-y-3.5">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['all', `All (${TOTAL_ROC_CODES})`],
                      ['feb2026', 'Feb 2026 (5)'],
                      ['legacy', 'Legacy pairs (8)'],
                      ['mca', 'MCA-specific (3)'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={rocFilter === key}
                      onClick={() => setRocFilter(key)}
                      className={cn(
                        'cursor-pointer rounded-full border px-3 py-1.5 text-[12px] font-medium transition-[background-color,border-color,color] duration-150 ease-out',
                        rocFilter === key
                          ? 'border-crimson-border bg-crimson-soft text-crimson-deep'
                          : 'border-black/10 bg-white/60 text-copy hover:bg-white hover:text-ink',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-52">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#7a7772]"
                  />
                  <Input
                    type="search"
                    value={rocQuery}
                    onChange={(e) => setRocQuery(e.target.value)}
                    placeholder="Filter state or code…"
                    aria-label="Filter ROC codes"
                    className="h-9 pr-3 pl-8.5 text-[12.5px]"
                  />
                </div>
              </div>

              {rocEntries.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-copy">
                  No ROC codes match “{rocQuery}”.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {rocEntries.map(([code, entry]) => (
                    <div
                      key={code}
                      className="flex items-start gap-2.5 rounded-[14px] border border-black/8 bg-white/65 px-3 py-2.5"
                    >
                      <span className="shrink-0 rounded-[6px] border border-crimson-border bg-crimson-soft px-1.5 py-1 font-mono text-[11.5px] leading-none font-semibold text-crimson-deep">
                        {code}
                      </span>
                      <div className="min-w-0 leading-snug">
                        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-ink">
                          <span>{entry.state}</span>
                          {entry.legacy && (
                            <span className="rounded-full border border-black/10 bg-[#f1f0ed] px-1.5 py-0.5 text-[10px] leading-none font-medium text-copy">
                              legacy
                            </span>
                          )}
                          {FEB_2026_CODES.has(code) && (
                            <span className="rounded-full border border-valid-border bg-valid-soft px-1.5 py-0.5 text-[10px] leading-none font-medium text-valid">
                              Feb ’26
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11.5px] text-copy">{entry.roc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="types" className="mt-0">
              <dl className="m-0 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {typeEntries.map(([code, entry]) => (
                  <div
                    key={code}
                    className="flex items-baseline gap-3 rounded-[14px] border border-black/8 bg-white/65 px-3.5 py-3"
                  >
                    <dt className="shrink-0 rounded-[6px] border border-[#e7cfa9] bg-[#faf1e2] px-1.5 py-1 font-mono text-[12px] leading-none font-semibold text-[#7a420b]">
                      {code}
                    </dt>
                    <dd className="m-0 min-w-0 text-[13px] text-ink">
                      {entry.label}
                      {entry.isLlp && (
                        <span className="ml-1.5 text-[11px] font-medium text-copy">(LLP)</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </dialog>
  );
}
