import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';

import { SegmentBreakdown } from '@/components/SegmentBreakdown';
import { Button } from '@/components/ui/button';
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
}

/** Accessible native `<dialog>` cheat sheet styled for the warm alabaster paper theme. */
export function FormatReferenceModal({ open, onOpenChange }: FormatReferenceModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<'anatomy' | 'roc' | 'types'>('anatomy');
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
      className="fastcin-dialog m-auto max-h-[86dvh] w-[min(92vw,760px)] overflow-hidden rounded-[17px] border border-black/10 bg-[#fafaf9] p-0 text-[#202020] shadow-2xl"
    >
      <div className="flex max-h-[86dvh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-black/8 px-5 py-4">
          <div>
            <h2
              id="format-ref-title"
              className="text-[15.5px] font-medium tracking-[-0.015em] text-[#202020]"
            >
              MCA Identifier Format Reference
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#62605d]">
              {TOTAL_ROC_CODES} ROC codes across {TOTAL_STATES} states &amp; UTs, plus{' '}
              {TOTAL_COMPANY_TYPES} company-type codes sourced from the parser registries.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close format reference"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-[#62605d] transition-colors hover:bg-black/6 hover:text-[#202020]"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value as 'anatomy' | 'roc' | 'types')}
          className="flex min-h-0 flex-1 flex-col gap-0"
        >
          <div className="border-b border-black/8 bg-black/[0.025] px-5 py-2">
            <TabsList className="h-auto w-full flex-wrap justify-start gap-1 border-0 bg-transparent p-0">
              <TabsTrigger
                value="anatomy"
                className="h-8 rounded-full px-3 text-[12.5px] text-[#4a4a4a] data-[state=active]:bg-white data-[state=active]:text-[#202020] data-[state=active]:shadow-xs"
              >
                CIN / LLPIN Anatomy
              </TabsTrigger>
              <TabsTrigger
                value="roc"
                className="h-8 rounded-full px-3 text-[12.5px] text-[#4a4a4a] data-[state=active]:bg-white data-[state=active]:text-[#202020] data-[state=active]:shadow-xs"
              >
                ROC Codes ({TOTAL_ROC_CODES})
              </TabsTrigger>
              <TabsTrigger
                value="types"
                className="h-8 rounded-full px-3 text-[12.5px] text-[#4a4a4a] data-[state=active]:bg-white data-[state=active]:text-[#202020] data-[state=active]:shadow-xs"
              >
                Company Types ({TOTAL_COMPANY_TYPES})
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <TabsContent value="anatomy" className="mt-0 space-y-5">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[13.5px] font-medium text-[#202020]">
                    Corporate Identity Number (CIN) · 21 characters
                  </h3>
                  <span className="font-mono text-[12px] text-[#62605d]">
                    L17110MH1973PLC019786
                  </span>
                </div>
                <div className="mt-3 rounded-xl border border-black/8 bg-white p-4">
                  <SegmentBreakdown segments={EXAMPLE_CIN_SEGMENTS} />
                </div>
                <ul className="mt-3 grid gap-1.5 text-[12.5px] text-[#4a4a4a] sm:grid-cols-2">
                  <li>
                    <strong className="text-[#202020]">Cross-field check:</strong> Listed OPC is
                    invalid; OPC prior to 2013 fails Companies Act, 2013 rule.
                  </li>
                  <li>
                    <strong className="text-[#202020]">Debt-listed warning:</strong>{' '}
                    <span className="font-mono">L + PTC</span> is flagged as uncommon.
                  </li>
                  <li>
                    <strong className="text-[#202020]">OCR hints:</strong> Common digit swaps like{' '}
                    <span className="font-mono">O→0</span>,{' '}
                    <span className="font-mono">I→1</span>,{' '}
                    <span className="font-mono">B→8</span> are detected in numeric fields.
                  </li>
                  <li>
                    <strong className="text-[#202020]">Feb 2026 ROCs:</strong>{' '}
                    <span className="font-mono">DC, UW, MR, ME, WR</span> are supported.
                  </li>
                </ul>
              </div>

              <div className="grid gap-3 border-t border-black/8 pt-4 sm:grid-cols-2">
                <div className="rounded-xl border border-black/8 bg-white p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[13px] font-medium text-[#202020]">LLPIN</h3>
                    <span className="rounded-md border border-black/10 bg-[#f4f3f0] px-2 py-0.5 font-mono text-[12px] font-medium text-[#202020]">
                      AAA-1234
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#4a4a4a]">
                    3 letters, hyphen, and 4 digits. Does not encode state, ROC, or incorporation
                    year.
                  </p>
                </div>

                <div className="rounded-xl border border-black/8 bg-white p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[13px] font-medium text-[#202020]">FCRN</h3>
                    <span className="rounded-md border border-black/10 bg-[#f4f3f0] px-2 py-0.5 font-mono text-[12px] font-medium text-[#202020]">
                      F12345
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#4a4a4a]">
                    Foreign Company Registration Number (<span className="font-mono">F</span> + 5
                    digits). State, ROC, and year are not encoded.
                  </p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="roc" className="mt-0 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1">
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
                      onClick={() => setRocFilter(key)}
                      className={cn(
                        'cursor-pointer rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors',
                        rocFilter === key
                          ? 'border-[#eabcc7] bg-[#fbeef1] text-[#991f3b]'
                          : 'border-black/10 bg-white text-[#4a4a4a] hover:bg-black/[0.03] hover:text-[#202020]',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-52">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#787570]"
                  />
                  <Input
                    type="search"
                    value={rocQuery}
                    onChange={(e) => setRocQuery(e.target.value)}
                    placeholder="Filter state or code…"
                    aria-label="Filter ROC codes"
                    className="h-8 pl-8.5 text-[12.5px]"
                  />
                </div>
              </div>

              {rocEntries.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[#62605d]">
                  No ROC codes match “{rocQuery}”.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {rocEntries.map(([code, entry]) => (
                    <div
                      key={code}
                      className="flex items-start gap-2.5 rounded-xl border border-black/8 bg-white px-3 py-2"
                    >
                      <span className="shrink-0 rounded-md border border-[#eabcc7] bg-[#fbeef1] px-1.5 py-0.5 font-mono text-[11.5px] font-semibold text-[#991f3b]">
                        {code}
                      </span>
                      <div className="min-w-0 leading-snug">
                        <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-[#202020]">
                          <span>{entry.state}</span>
                          {entry.legacy && (
                            <span className="rounded-full border border-black/10 bg-[#f4f3f0] px-1.5 py-0 text-[10px] font-medium text-[#62605d]">
                              legacy
                            </span>
                          )}
                          {FEB_2026_CODES.has(code) && (
                            <span className="rounded-full border border-[#b8dacb] bg-[#ecf5f1] px-1.5 py-0 text-[10px] font-medium text-[#125841]">
                              Feb ’26
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-[#62605d]">{entry.roc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="types" className="mt-0">
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {typeEntries.map(([code, entry]) => (
                  <div
                    key={code}
                    className="flex items-baseline gap-3 rounded-xl border border-black/8 bg-white px-3 py-2.5"
                  >
                    <dt className="shrink-0 rounded-md border border-[#edd0af] bg-[#fdf3e8] px-1.5 py-0.5 font-mono text-[12px] font-semibold text-[#8f470c]">
                      {code}
                    </dt>
                    <dd className="min-w-0 text-[13px] text-[#202020]">
                      {entry.label}
                      {entry.isLlp && (
                        <span className="ml-1.5 text-[11px] font-medium text-[#62605d]">
                          (LLP)
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </TabsContent>
          </div>
        </Tabs>

        <div className="flex items-center justify-between gap-2 border-t border-black/8 bg-black/[0.025] px-5 py-2.5 text-[12px] text-[#62605d]">
          <span>Press Esc to close</span>
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </div>
      </div>
    </dialog>
  );
}
