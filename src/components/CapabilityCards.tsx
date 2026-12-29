import { ArrowUpRight } from 'lucide-react';

import { DotMatrix } from '@/components/DotMatrix';
import type { BatchSummary } from '@/core/types';
import { COMPANY_TYPES } from '@/core/registries/companyTypes';
import { ROC_CODES } from '@/core/registries/rocCodes';
import { cn } from '@/lib/utils';
import type { FilterKey } from '@/utils/filters';

export type ReferenceTab = 'anatomy' | 'roc' | 'types';

const TOTAL_ROC_CODES = Object.keys(ROC_CODES).length;
const TOTAL_COMPANY_TYPES = Object.keys(COMPANY_TYPES).length;

interface CapabilityCardsProps {
  summary: BatchSummary;
  hasInput: boolean;
  activeFilter: FilterKey;
  onSelectFilter: (filter: FilterKey) => void;
  onOpenReference: (tab: ReferenceTab) => void;
}

type FlagTone = 'flag--pine' | 'flag--amber' | 'flag--crimson';

interface FlagSpec {
  tone: FlagTone;
  label: string;
  value: string;
  unit: string;
  cta: string;
  ariaLabel: string;
  selected: boolean;
  onClick: () => void;
}

/**
 * Three atmospheric flags under the hero headline.
 * Before any input they summarize registry coverage and open the matching
 * Format guide tab. Once identifiers exist they turn into live status
 * filters (Valid / Warnings / Invalid) that filter and reveal the results.
 */
export function CapabilityCards({
  summary,
  hasInput,
  activeFilter,
  onSelectFilter,
  onOpenReference,
}: CapabilityCardsProps) {
  const flags: FlagSpec[] = hasInput
    ? [
        {
          tone: 'flag--pine',
          label: 'Pattern valid',
          value: summary.valid.toLocaleString('en-US'),
          unit: 'ok',
          cta: 'View pattern-valid',
          ariaLabel: `${summary.valid} pattern-valid ${summary.valid === 1 ? 'entry' : 'entries'}. Format matches only — company existence not checked. Show pattern-valid results.`,
          selected: activeFilter === 'valid',
          onClick: () => onSelectFilter('valid'),
        },
        {
          tone: 'flag--amber',
          label: 'Rule warnings',
          value: summary.warnings.toLocaleString('en-US'),
          unit: 'warn',
          cta: 'View warnings',
          ariaLabel: `${summary.warnings} rule ${summary.warnings === 1 ? 'warning' : 'warnings'}. Show warnings.`,
          selected: activeFilter === 'warnings',
          onClick: () => onSelectFilter('warnings'),
        },
        {
          tone: 'flag--crimson',
          label: 'Invalid entries',
          value: summary.invalid.toLocaleString('en-US'),
          unit: 'err',
          cta: 'View invalid',
          ariaLabel: `${summary.invalid} invalid ${summary.invalid === 1 ? 'entry' : 'entries'}. Show invalid results.`,
          selected: activeFilter === 'invalid',
          onClick: () => onSelectFilter('invalid'),
        },
      ]
    : [
        {
          tone: 'flag--pine',
          label: 'ROC registry',
          value: String(TOTAL_ROC_CODES),
          unit: 'codes',
          cta: 'View codes',
          ariaLabel: `ROC registry: ${TOTAL_ROC_CODES} MCA ROC codes. Open the ROC codes guide.`,
          selected: false,
          onClick: () => onOpenReference('roc'),
        },
        {
          tone: 'flag--amber',
          label: 'CIN structure',
          value: '21',
          unit: 'chars',
          cta: 'View format',
          ariaLabel: 'CIN structure: 21 characters across six segments. Open the format guide.',
          selected: false,
          onClick: () => onOpenReference('anatomy'),
        },
        {
          tone: 'flag--crimson',
          label: 'Company types',
          value: String(TOTAL_COMPANY_TYPES),
          unit: 'types',
          cta: 'View types',
          ariaLabel: `Company types: ${TOTAL_COMPANY_TYPES} MCA company type codes. Open the company types guide.`,
          selected: false,
          onClick: () => onOpenReference('types'),
        },
      ];

  return (
    // The container lives one level above the grid so the narrow-width queries
    // can restyle the grid itself, not only its flags.
    <div className="flags-scope">
      <div
        role="group"
        aria-label={hasInput ? 'Batch status filters' : 'Registry reference'}
        className="flags"
      >
        {flags.map((flag) => (
          <button
            key={flag.tone}
            type="button"
            aria-label={flag.ariaLabel}
            aria-pressed={hasInput ? flag.selected : undefined}
            onClick={flag.onClick}
            className={cn('flag enter-flag', flag.tone)}
          >
            <span className="flag-inner">
              <span className="flag-label enter-flag-label">{flag.label}</span>
              <span className="flag-readout enter-flag-readout" aria-hidden="true">
                <DotMatrix text={flag.value} pitchX={4.7} pitchY={4.15} radius={1.95} />
                <span className="flag-unit">{flag.unit}</span>
              </span>
              <span className="flag-cta enter-flag-cta" aria-hidden="true">
                {flag.cta}
                <ArrowUpRight strokeWidth={2.4} />
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
