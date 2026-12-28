import { DotMatrix } from '@/components/DotMatrix';
import type { BatchSummary } from '@/core/types';
import { COMPANY_TYPES } from '@/core/registries/companyTypes';
import { ROC_CODES } from '@/core/registries/rocCodes';
import { cn } from '@/lib/utils';
import type { FilterKey } from '@/utils/filters';

const TOTAL_ROC_CODES = Object.keys(ROC_CODES).length;
const TOTAL_COMPANY_TYPES = Object.keys(COMPANY_TYPES).length;

interface CapabilityCardsProps {
  summary: BatchSummary;
  hasInput: boolean;
  activeFilter: FilterKey;
  onSelectFilter: (filter: FilterKey) => void;
  onLoadSample: () => void;
  onOpenReference: () => void;
  onTriggerUpload: () => void;
}

/**
 * Three compact status flag tiles placed directly under the left-column hero heading.
 * Before validation they summarize registry coverage; after input they show live counts
 * and filter the results ledger on click.
 */
export function CapabilityCards({
  summary,
  hasInput,
  activeFilter,
  onSelectFilter,
  onLoadSample,
  onOpenReference,
  onTriggerUpload,
}: CapabilityCardsProps) {
  const tiles = hasInput
    ? [
        {
          key: 'valid' as const,
          label: 'Valid format',
          value: String(summary.valid),
          unit: 'ok',
          toneClass: 'bg-[#9b2642] text-white',
          ringClass: 'outline-[#1e1e1e]',
          onClick: () => onSelectFilter('valid'),
        },
        {
          key: 'warnings' as const,
          label: 'Rule warnings',
          value: String(summary.warnings),
          unit: 'warn',
          toneClass: 'bg-[#222220] text-white',
          ringClass: 'outline-[#9b2642]',
          onClick: () => onSelectFilter('warnings'),
        },
        {
          key: 'invalid' as const,
          label: 'Invalid entries',
          value: String(summary.invalid),
          unit: 'err',
          toneClass: 'border border-black/14 bg-white text-[#1e1e1e]',
          ringClass: 'outline-[#1e1e1e]',
          onClick: () => onSelectFilter('invalid'),
        },
      ]
    : [
        {
          key: 'valid' as const,
          label: 'ROC registry',
          value: String(TOTAL_ROC_CODES),
          unit: 'codes',
          toneClass: 'bg-[#9b2642] text-white',
          ringClass: 'outline-[#1e1e1e]',
          onClick: onLoadSample,
        },
        {
          key: 'warnings' as const,
          label: 'CIN structure',
          value: '21',
          unit: 'chars',
          toneClass: 'bg-[#222220] text-white',
          ringClass: 'outline-[#9b2642]',
          onClick: onOpenReference,
        },
        {
          key: 'invalid' as const,
          label: 'Company types',
          value: String(TOTAL_COMPANY_TYPES),
          unit: 'types',
          toneClass: 'border border-black/14 bg-white text-[#1e1e1e]',
          ringClass: 'outline-[#1e1e1e]',
          onClick: onTriggerUpload,
        },
      ];

  return (
    <div
      role="group"
      aria-label={hasInput ? 'Validation status filters' : 'Registry overview'}
      className="grid grid-cols-3 gap-2.5 sm:gap-3"
    >
      {tiles.map((tile) => {
        const selected = hasInput && activeFilter === tile.key;
        return (
          <button
            key={tile.key}
            type="button"
            aria-pressed={hasInput ? selected : undefined}
            onClick={tile.onClick}
            className={cn(
              'flex min-h-[104px] min-w-0 cursor-pointer flex-col justify-between rounded-[10px] p-3 text-left transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:scale-[0.98] sm:min-h-[112px] sm:p-3.5',
              tile.toneClass,
              selected && cn('outline-2 outline-offset-2', tile.ringClass),
            )}
          >
            <span className="text-[11.5px] leading-tight font-medium opacity-92 sm:text-[12px]">
              {tile.label}
            </span>
            <span className="mt-3 flex items-end gap-1.5">
              <DotMatrix
                text={tile.value}
                pitchX={4.4}
                pitchY={4}
                radius={1.7}
                className="h-[22px] w-auto shrink-0 sm:h-[26px]"
                ariaLabel={`${tile.value} ${tile.unit}`}
              />
              <span className="pb-0.5 text-[11px] leading-none opacity-80 sm:text-[11.5px]">
                {tile.unit}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
