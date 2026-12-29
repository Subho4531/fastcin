import { Search, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { BatchSummary } from '@/core/types';
import { cn } from '@/lib/utils';
import type { FilterKey } from '@/utils/filters';

interface FilterTabsProps {
  summary: BatchSummary;
  query: string;
  onQueryChange: (query: string) => void;
  hasActiveFilter: boolean;
  onClearFilters: () => void;
  visible: number;
  onExportCsv: () => void;
  onExportJson: () => void;
}

/** Transparent hairline toolbar: filter pills, search field, and CSV/JSON export pills. */
export function FilterTabs({
  summary,
  query,
  onQueryChange,
  hasActiveFilter,
  onClearFilters,
  visible,
  onExportCsv,
  onExportJson,
}: FilterTabsProps) {
  const tabs: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: summary.total },
    { key: 'valid', label: 'Pattern valid', count: summary.valid },
    { key: 'warnings', label: 'Warnings', count: summary.warnings },
    { key: 'invalid', label: 'Invalid', count: summary.invalid },
  ];

  if (summary.duplicates > 0) {
    tabs.push({ key: 'duplicates', label: 'Duplicates', count: summary.duplicates });
  }

  return (
    <div className="flex flex-col gap-3 px-4 py-3.5 sm:px-5 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex flex-wrap items-center gap-1">
        <TabsList className="h-auto flex-wrap justify-start gap-1 rounded-none border-0 bg-transparent p-0">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.key}
              value={tab.key}
              className="h-8 gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-copy shadow-none transition-[background-color,color] duration-150 ease-out hover:bg-black/5 hover:text-ink data-[state=active]:bg-ink data-[state=active]:text-white data-[state=active]:shadow-none"
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] opacity-70 tabular-nums">
                {tab.count.toLocaleString()}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>

        {hasActiveFilter && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            type="button"
            className="h-8 px-2.5 text-[12.5px]"
          >
            Reset
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-[224px]">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-copy"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search code, state, ROC"
            aria-label="Search results"
            className={cn(
              'h-9 text-[12.5px] [&::-webkit-search-cancel-button]:appearance-none',
              query.length > 0 ? 'pr-8 pl-8.5' : 'pl-8.5',
            )}
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search query"
              className="absolute top-1/2 right-1.5 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-copy transition-[background-color,color,transform] duration-150 ease-out hover:bg-black/8 hover:text-ink active:scale-95"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={onExportCsv}
            disabled={visible === 0}
            aria-label={`Export ${visible} rows as CSV`}
            type="button"
            className="h-9 flex-1 px-3.5 text-[12.5px] sm:flex-none"
          >
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onExportJson}
            disabled={visible === 0}
            aria-label={`Export ${visible} rows as JSON`}
            type="button"
            className="h-9 flex-1 px-3.5 text-[12.5px] sm:flex-none"
          >
            Export JSON
          </Button>
        </div>
      </div>
    </div>
  );
}
