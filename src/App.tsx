import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';

import { CapabilityCards, type ReferenceTab } from '@/components/CapabilityCards';
import { DotMatrix } from '@/components/DotMatrix';
import { FilterTabs } from '@/components/FilterTabs';
import { FormatReferenceModal } from '@/components/FormatReferenceModal';
import { InputPanel, type InputPanelHandle } from '@/components/InputPanel';
import { Logo } from '@/components/Logo';
import { ResultCards } from '@/components/ResultCards';
import { ResultsTable } from '@/components/ResultsTable';
import { SpecimenStrip } from '@/components/SpecimenStrip';
import { VerifyRegistryButton } from '@/components/VerifyRegistryButton';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import type { BatchResult } from '@/core/types';
import { SAMPLE_BATCH } from '@/data/sampleBatch';
import { useParseBatch } from '@/hooks/useParseBatch';
import { exportCsv, exportJson } from '@/utils/exportCsv';
import { filterResults, type FilterKey } from '@/utils/filters';

const EMPTY: BatchResult = {
  results: [],
  summary: { total: 0, valid: 0, warnings: 0, invalid: 0, duplicates: 0 },
};

/**
 * FastCIN start page on the warm alabaster paper stage:
 * - Left column: bold display headline with the dot-matrix "CIN", lead copy and
 *   three atmospheric flags (registry coverage, then live batch counts).
 * - Right column: frosted sheet with one auto-expanding identifier field that
 *   opens a second-line slot as soon as the first identifier is present.
 * - Below: a results sheet revealed on check / sample / example / flag selection.
 */
export default function App() {
  const [text, setText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const [refOpen, setRefOpen] = useState(false);
  const [refTab, setRefTab] = useState<ReferenceTab>('anatomy');

  const inputRef = useRef<InputPanelHandle>(null);
  const deferredText = useDeferredValue(text);
  const parsed = useParseBatch(deferredText);

  // One-shot entrance: drop the animation class once the choreography has played.
  // The inline script in index.html removes it as a failsafe if React never mounts.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      document.documentElement.classList.remove('entrance-active');
    }, 1900);
    return () => window.clearTimeout(timer);
  }, []);

  const batch = parsed?.result ?? EMPTY;
  const hasInput = batch.summary.total > 0;
  const showResults = submitted && hasInput;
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

  const revealResults = () => {
    setSubmitted(true);
    setFilter('all');
    setQuery('');
    scrollToResults();
  };

  const loadSample = () => {
    setText(SAMPLE_BATCH);
    setSubmitted(true);
    setQuery('');
    setFilter('all');
    scrollToResults();
  };

  const pickExample = (id: string) => {
    setText(id);
    setSubmitted(true);
    setQuery('');
    setFilter('all');
    scrollToResults();
  };

  const selectFlagFilter = (next: FilterKey) => {
    setSubmitted(true);
    setFilter(next);
    scrollToResults();
  };

  const openReference = (tab: ReferenceTab = 'anatomy') => {
    setRefTab(tab);
    setRefOpen(true);
  };

  const clearFilters = () => {
    setFilter('all');
    setQuery('');
  };

  const handleTextChange = (next: string) => {
    setText(next);
    if (next.trim() === '') {
      setSubmitted(false);
      setFilter('all');
      setQuery('');
    }
  };

  return (
    <div className="page flex min-h-dvh flex-col text-ink">
      <a
        href="#main"
        className="fixed top-[-100px] left-4 z-50 rounded-full bg-ink px-4 py-2 text-[13px] font-medium text-white focus:top-3"
      >
        Skip to main content
      </a>

      {/* Frosted chrome bar */}
      <header className="site-header sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
          <a
            href="#main"
            aria-label="FastCIN — back to top"
            className="inline-flex min-h-[44px] items-center rounded-full no-underline"
          >
            <Logo />
          </a>

          <nav aria-label="Primary" className="flex items-center gap-0.5 sm:gap-1.5">
            <button
              type="button"
              onClick={() => openReference('anatomy')}
              className="link-draw inline-flex min-h-[44px] cursor-pointer items-center rounded-full px-2.5 text-[13.5px] font-medium text-copy transition-colors duration-150 ease-out hover:text-ink"
            >
              Format guide
            </button>
            {showResults && (
              <a
                href="#results"
                className="link-draw inline-flex min-h-[44px] items-center rounded-full px-2.5 text-[13.5px] font-medium text-copy no-underline transition-colors duration-150 ease-out hover:text-ink"
              >
                Results
              </a>
            )}
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        {/* Two-part hero: headline + flags on the left, input sheet on the right */}
        <section
          aria-label="CIN and LLPIN validator"
          className="relative mx-auto w-full max-w-[1200px] px-4 pt-7 pb-10 sm:px-8 sm:pt-10 lg:px-12 lg:pt-14 lg:pb-16"
        >
          <div className="grid grid-cols-1 items-stretch gap-9 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-10 xl:gap-14">
            {/* Left column */}
            <div className="flex min-w-0 flex-col justify-between gap-8 lg:py-1">
              <div className="space-y-5">
                <h1 className="hero-title m-0 text-ink">
                  <span className="enter-line block">
                    Check{' '}
                    <span className="dot-word text-crimson">
                      <DotMatrix
                        text="CIN"
                        pitchX={5.2}
                        pitchY={4.6}
                        radius={2.15}
                        ariaLabel="CIN"
                      />
                    </span>
                  </span>
                  <span className="enter-line enter-line-2 block">and LLPIN batches</span>
                </h1>
                <p className="enter-copy m-0 max-w-[44ch] text-[16px] leading-[1.6] text-copy">
                  Decodes every CIN, LLPIN, and FCRN in your browser against 47 MCA ROC codes and 11
                  company types. Errors are marked inline, and exports are formula-safe.
                </p>
              </div>

              <div className="enter-specimen">
                <SpecimenStrip />
              </div>

              <div className="enter-meta space-y-2.5">
                <p className="m-0 text-[12.5px] font-medium tracking-[-0.005em] text-copy">
                  {hasInput ? 'Live batch summary' : 'Registry coverage'}
                </p>
                <CapabilityCards
                  summary={batch.summary}
                  hasInput={hasInput}
                  activeFilter={filter}
                  onSelectFilter={selectFlagFilter}
                  onOpenReference={openReference}
                />
              </div>
            </div>

            {/* Right column: one auto-expanding identifier sheet */}
            <div className="enter-panel flex min-w-0 flex-col">
              <InputPanel
                ref={inputRef}
                value={text}
                results={batch.results}
                identifierCount={batch.summary.total}
                parseMs={parsed?.ms ?? null}
                parseSource={parsed?.source ?? null}
                onChange={handleTextChange}
                onLoadSample={loadSample}
                onSubmit={revealResults}
                onPickExample={pickExample}
              >
                <VerifyRegistryButton results={batch.results} />
              </InputPanel>
            </div>
          </div>
        </section>

        {/* Results sheet revealed below after a validate action */}
        {showResults && (
          <section
            id="results"
            aria-labelledby="results-title"
            className="results-enter relative border-t border-black/8 py-9 sm:py-11"
          >
            <div className="mx-auto max-w-[1200px] px-4 sm:px-8 lg:px-12">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                <h2
                  id="results-title"
                  className="m-0 text-[clamp(24px,2.5vw,30px)] leading-[1.1] font-semibold tracking-[-0.028em] text-ink"
                >
                  Validation results
                </h2>
                <p className="m-0 text-[13px] leading-snug text-copy">
                  Showing {visible.length.toLocaleString()} of{' '}
                  {batch.summary.total.toLocaleString()}. Select a row to inspect its segments.
                </p>
              </div>

              <Tabs
                value={filter}
                onValueChange={(value) => setFilter(value as FilterKey)}
                className="gap-0"
              >
                <div className="sheet overflow-hidden">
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
                      <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                        <p className="m-0 text-[15px] font-medium text-ink">
                          No identifiers match this filter.
                        </p>
                        <p className="m-0 text-[13px] text-copy">
                          Clear your search term or switch back to All.
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={clearFilters}
                          type="button"
                          className="mt-2"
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
            </div>
          </section>
        )}
      </main>

      <footer className="mt-auto border-t border-black/8">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-4 py-6 text-[12.5px] leading-relaxed text-copy sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Logo markClassName="size-[20px]" wordClassName="text-[14.5px]" />
            <p className="m-0 max-w-[68ch]">
              Structural validation follows MCA CIN and LLPIN rules. Not affiliated with the
              Ministry of Corporate Affairs.
            </p>
          </div>
          <p className="m-0 shrink-0">Runs locally with no server storage.</p>
        </div>
      </footer>

      <FormatReferenceModal
        open={refOpen}
        onOpenChange={setRefOpen}
        tab={refTab}
        onTabChange={setRefTab}
      />
    </div>
  );
}
