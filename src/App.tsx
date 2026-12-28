import { useDeferredValue, useMemo, useRef, useState } from 'react';

import { CapabilityCards } from '@/components/CapabilityCards';
import { DotMatrix } from '@/components/DotMatrix';
import { FilterTabs } from '@/components/FilterTabs';
import { FormatReferenceModal } from '@/components/FormatReferenceModal';
import { InputPanel, type InputPanelHandle } from '@/components/InputPanel';
import { ResultCards } from '@/components/ResultCards';
import { ResultsTable } from '@/components/ResultsTable';
import { VerifyRegistryButton } from '@/components/VerifyRegistryButton';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import type { BatchResult } from '@/core/types';
import { SAMPLE_BATCH, SAMPLE_BATCH_COUNT } from '@/data/sampleBatch';
import { useParseBatch } from '@/hooks/useParseBatch';
import { exportCsv, exportJson } from '@/utils/exportCsv';
import { filterResults, type FilterKey } from '@/utils/filters';

const EMPTY: BatchResult = {
  results: [],
  summary: { total: 0, valid: 0, warnings: 0, invalid: 0, duplicates: 0 },
};

/**
 * Minimalist FastCIN workspace laid over the attached paper & glass-card template:
 * - Slim transparent header (FastCIN + Format reference + Sample trigger)
 * - Two-column masthead with dot-matrix crimson word ("Instant")
 * - Three atmospheric glass cards (live dot-matrix metrics once pasted)
 * - Frosted-paper batch input sheet
 * - Seamless frosted-paper results ledger + quiet disclaimer footer
 */
export default function App() {
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const [refOpen, setRefOpen] = useState(false);

  const inputRef = useRef<InputPanelHandle>(null);
  const deferredText = useDeferredValue(text);
  const parsed = useParseBatch(deferredText);

  const batch = parsed?.result ?? EMPTY;
  const lineCount = text === '' ? 0 : text.split(/\r\n|\r|\n/).length;
  const hasInput = batch.summary.total > 0;
  const hasActiveFilter = filter !== 'all' || query.trim() !== '';

  const visible = useMemo(
    () => filterResults(batch.results, filter, query),
    [batch.results, filter, query],
  );

  const scrollToResults = () => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => {
      document
        .getElementById('results')
        ?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    });
  };

  const loadSample = () => {
    setText(SAMPLE_BATCH);
    setQuery('');
    setFilter('all');
    scrollToResults();
  };

  const selectCardFilter = (next: FilterKey) => {
    setFilter(next);
    scrollToResults();
  };

  const clearFilters = () => {
    setFilter('all');
    setQuery('');
  };

  const handleTextChange = (next: string) => {
    setText(next);
    if (next.trim() === '') {
      setFilter('all');
      setQuery('');
    }
  };

  return (
    <div className="paper-stage flex min-h-dvh flex-col text-[#222222]">
      {/* Slim minimal top bar resting lightly on the alabaster paper */}
      <header className="mx-auto flex h-13 w-full max-w-[1333px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
        <a
          href="#top"
          className="text-[14.5px] font-semibold tracking-[-0.025em] text-[#202020] no-underline"
        >
          FastCIN
        </a>
        <div className="flex items-center gap-5 text-[13px] font-medium text-[#4a4a4a]">
          <button
            type="button"
            onClick={() => setRefOpen(true)}
            className="cursor-pointer transition-colors hover:text-[#202020]"
          >
            Format reference
          </button>
          <button
            type="button"
            onClick={loadSample}
            className="hidden cursor-pointer transition-colors hover:text-[#ad314d] sm:inline"
          >
            Sample ({SAMPLE_BATCH_COUNT} IDs)
          </button>
        </div>
      </header>

      <main
        id="top"
        className="mx-auto flex w-full max-w-[1333px] flex-1 flex-col gap-6 px-4 pt-3 pb-10 sm:gap-7 sm:px-8 sm:pt-5 lg:px-12"
      >
        {/* Two-column masthead echoing the attached template exactly */}
        <section
          aria-label="FastCIN overview"
          className="enter-1 grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,clamp(280px,34vw,470px))] md:gap-10"
        >
          <h1 className="m-0 text-[clamp(28px,3.6vw,47px)] leading-[1.18] font-normal tracking-[0.01em] text-[#202020]">
            <span className="flex flex-wrap items-center gap-x-[0.28em]">
              <span>Built for</span>
              <span className="inline-block translate-y-[0.06em] text-[#ad314d]">
                <DotMatrix
                  text="Instant"
                  pitchX={4.4}
                  pitchY={4}
                  radius={1.75}
                  className="h-[0.74em] w-auto"
                  ariaLabel="Instant"
                />
              </span>
            </span>
            <span className="block">CIN Checks</span>
          </h1>
          <p className="m-0 pt-1 text-[14.5px] leading-[1.6] tracking-[-0.015em] text-[#4a4a4a] md:text-[16px]">
            Every identifier is decoded locally with exact inline error spans, color-coded segments,
            and formula-safe CSV export — no login, no server storage.
          </p>
        </section>

        {/* Signature 3-card atmospheric row with live dot-matrix metrics */}
        <CapabilityCards
          summary={batch.summary}
          hasInput={hasInput}
          activeFilter={filter}
          onSelectFilter={selectCardFilter}
          onLoadSample={loadSample}
          onOpenReference={() => setRefOpen(true)}
          onTriggerUpload={() => inputRef.current?.openUpload()}
        />

        {/* Frosted-paper batch input sheet */}
        <section aria-label="Batch input">
          <InputPanel
            ref={inputRef}
            value={text}
            lineCount={lineCount}
            identifierCount={batch.summary.total}
            parseMs={parsed?.ms ?? null}
            parseSource={parsed?.source ?? null}
            onChange={handleTextChange}
            onLoadSample={loadSample}
          >
            <VerifyRegistryButton results={batch.results} />
          </InputPanel>
        </section>

        {/* Seamless frosted-paper results ledger */}
        {hasInput && (
          <section id="results" aria-label="Validation results">
            <Tabs
              value={filter}
              onValueChange={(value) => setFilter(value as FilterKey)}
              className="gap-0"
            >
              <div className="paper-sheet overflow-hidden rounded-[17px]">
                <FilterTabs
                  summary={batch.summary}
                  query={query}
                  onQueryChange={setQuery}
                  hasActiveFilter={hasActiveFilter}
                  onClearFilters={clearFilters}
                  visible={visible.length}
                  onExportCsv={() => exportCsv(visible)}
                  onExportJson={() => exportJson(visible)}
                />

                <TabsContent value={filter} className="mt-0">
                  {visible.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                      <p className="text-[13.5px] font-medium text-[#202020]">
                        No identifiers match the current filter.
                      </p>
                      <p className="text-[12.5px] text-[#62605d]">
                        Clear your search term or switch back to All to inspect every row.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearFilters}
                        type="button"
                        className="mt-1"
                      >
                        Clear filters
                      </Button>
                    </div>
                  ) : (
                    <>
                      <ResultsTable results={visible} />
                      <ResultCards results={visible} />
                    </>
                  )}
                </TabsContent>
              </div>
            </Tabs>
          </section>
        )}
      </main>

      <footer className="mx-auto mt-auto flex w-full max-w-[1333px] flex-col gap-1 border-t border-black/8 px-4 py-5 text-[12px] text-[#62605d] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
        <p>
          Structural validation based on MCA CIN/LLPIN rules. Not affiliated with the Ministry of
          Corporate Affairs.
        </p>
        <p className="font-mono text-[11.5px] text-[#787570]">FastCIN · local decode</p>
      </footer>

      <FormatReferenceModal open={refOpen} onOpenChange={setRefOpen} />
    </div>
  );
}
