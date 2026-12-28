import { lookupCompanyType } from '@/core/registries/companyTypes';
import { lookupRoc } from '@/core/registries/rocCodes';
import type { ParseResult, ValidationIssue } from '@/core/types';

export type SegmentTone =
  | 'blue'
  | 'slate'
  | 'emerald'
  | 'violet'
  | 'amber'
  | 'sky'
  | 'warning'
  | 'error'
  | 'neutral';

export interface DecodedSegment {
  id: string;
  chars: string;
  label: string;
  detail: string;
  positions: string;
  tone: SegmentTone;
  issueSeverity: 'ERROR' | 'WARNING' | null;
}

type CinField = 'listing' | 'nic' | 'state' | 'year' | 'type' | 'regNo';
type CinBounds = Record<CinField, [number, number]>;

const CIN_FIELDS: CinField[] = ['listing', 'nic', 'state', 'year', 'type', 'regNo'];
const CIN_EXPECTED: Record<CinField, number> = {
  listing: 1,
  nic: 5,
  state: 2,
  year: 4,
  type: 3,
  regNo: 6,
};

function sliceBounds(value: string, [start, end]: [number, number]): string {
  return value.slice(Math.max(0, start), Math.min(Math.max(0, end), value.length));
}

function anchorRecovery(value: string): CinBounds {
  const len = value.length;
  let yearStart = 8;
  const yearRegionEnd = Math.min(12, len);
  for (let i = 6; i + 4 <= yearRegionEnd; i += 1) {
    if (/^\d{4}$/.test(value.slice(i, i + 4))) {
      yearStart = i;
      break;
    }
  }
  const year: [number, number] = [yearStart, yearStart + 4];
  const type: [number, number] = [yearStart + 4, Math.min(yearStart + 7, len)];
  const stateStart = Math.min(Math.max(yearStart - 2, 3), yearStart);
  const state: [number, number] = [stateStart, yearStart];
  const nic: [number, number] = [1, stateStart];
  const listing: [number, number] = [0, 1];
  const regNo: [number, number] = [type[1], len];
  return { listing, nic, state, year, type, regNo };
}

function repairBounds(value: string, bounds: CinBounds): CinBounds {
  const offender = CIN_FIELDS.find(
    (f) => sliceBounds(value, bounds[f]).length !== CIN_EXPECTED[f] && f !== 'listing',
  );
  if (!offender || offender === 'regNo') return bounds;
  const next: CinBounds = { ...bounds };
  for (const f of CIN_FIELDS) {
    if (f === offender) next[f] = [next[f][0], next[f][1] + 1];
    else if (bounds[f][0] >= bounds[offender][1]) next[f] = [next[f][0] + 1, next[f][1] + 1];
  }
  return next;
}

function highestIssueForSpan(
  issues: ValidationIssue[],
  [start, end]: [number, number],
  segmentName?: ValidationIssue['segment'],
): 'ERROR' | 'WARNING' | null {
  let highest: 'ERROR' | 'WARNING' | null = null;
  for (const issue of issues) {
    if (issue.severity === 'INFO') continue;
    const overlapsSpan =
      issue.span[1] > issue.span[0] && issue.span[0] < end && issue.span[1] > start;
    const matchesSegment = segmentName !== undefined && issue.segment === segmentName;
    if (!overlapsSpan && !matchesSegment) continue;
    if (issue.severity === 'ERROR') return 'ERROR';
    highest = 'WARNING';
  }
  return highest;
}

function formatPos([start, end]: [number, number]): string {
  const clampedEnd = Math.max(start, end);
  if (clampedEnd <= start) return `Pos ${start + 1}`;
  if (clampedEnd - start === 1) return `Pos ${start + 1}`;
  return `Pos ${start + 1}–${clampedEnd}`;
}

export const SEGMENT_TONE_CLASSES: Record<SegmentTone, string> = {
  blue: 'border-[#d6cbe6] bg-[#f4eff9] text-[#563d7c]',
  slate: 'border-[#d7d5d0] bg-[#f2f1ee] text-[#3a3835]',
  emerald: 'border-[#b8dacb] bg-[#ecf5f1] text-[#125841]',
  violet: 'border-[#e4c8d8] bg-[#f9eff4] text-[#7a3052]',
  amber: 'border-[#edd0af] bg-[#fdf3e8] text-[#8f470c]',
  sky: 'border-[#eac9be] bg-[#fbf1ed] text-[#8a3a24]',
  warning: 'border-[#e5ba86] bg-[#fcecd8] text-[#8f470c] ring-1 ring-[#edd0af]',
  error: 'border-[#e89fb0] bg-[#fce4e9] text-[#961d3a] ring-1 ring-[#efb8c4]',
  neutral: 'border-[#d7d5d0] bg-[#f2f1ee] text-[#62605d]',
};

function resolveTone(base: SegmentTone, severity: 'ERROR' | 'WARNING' | null): SegmentTone {
  if (severity === 'ERROR') return 'error';
  if (severity === 'WARNING') return 'warning';
  return base;
}

/**
 * Color-coded jwt.io-style segment breakdown for a parsed CIN, LLPIN, or FCRN.
 * Mirrors the frozen core parser's anchor recovery without modifying `src/core/`.
 */
export function decomposeIdentifier(result: ParseResult): DecodedSegment[] {
  const value = result.value;

  if (result.entityKind === 'Company') {
    let bounds = anchorRecovery(value);
    for (let i = 0; i < 2; i += 1) {
      const repaired = repairBounds(value, bounds);
      if (repaired === bounds) break;
      bounds = repaired;
    }

    const listingChars = sliceBounds(value, bounds.listing);
    const nicChars = sliceBounds(value, bounds.nic);
    const stateChars = sliceBounds(value, bounds.state);
    const yearChars = sliceBounds(value, bounds.year);
    const typeChars = sliceBounds(value, bounds.type);
    const regNoChars = sliceBounds(value, bounds.regNo);

    const rocEntry = lookupRoc(stateChars);
    const typeEntry = lookupCompanyType(typeChars);

    const listingSev = highestIssueForSpan(result.issues, bounds.listing, 'LISTING');
    const nicSev = highestIssueForSpan(result.issues, bounds.nic, 'NIC');
    const stateSev = highestIssueForSpan(result.issues, bounds.state, 'STATE/ROC');
    const yearSev = highestIssueForSpan(result.issues, bounds.year, 'YEAR');
    const typeSev = highestIssueForSpan(result.issues, bounds.type, 'TYPE');
    const regNoSev = highestIssueForSpan(result.issues, bounds.regNo, 'REG_NO');

    return [
      {
        id: 'listing',
        chars: listingChars || '∅',
        label: 'Listing',
        detail:
          listingChars === 'L' ? 'Listed' : listingChars === 'U' ? 'Unlisted' : 'Invalid flag',
        positions: formatPos(bounds.listing),
        tone: resolveTone('blue', listingSev),
        issueSeverity: listingSev,
      },
      {
        id: 'nic',
        chars: nicChars || '∅',
        label: 'Industry (NIC)',
        detail: /^\d{5}$/.test(nicChars) ? '5-digit NIC code' : 'Invalid NIC',
        positions: formatPos(bounds.nic),
        tone: resolveTone('slate', nicSev),
        issueSeverity: nicSev,
      },
      {
        id: 'state',
        chars: stateChars || '∅',
        label: 'State / ROC',
        detail: rocEntry ? rocEntry.roc : 'Unknown ROC',
        positions: formatPos(bounds.state),
        tone: resolveTone('emerald', stateSev),
        issueSeverity: stateSev,
      },
      {
        id: 'year',
        chars: yearChars || '∅',
        label: 'Year',
        detail: /^\d{4}$/.test(yearChars) ? `Inc. ${yearChars}` : 'Invalid year',
        positions: formatPos(bounds.year),
        tone: resolveTone('violet', yearSev),
        issueSeverity: yearSev,
      },
      {
        id: 'type',
        chars: typeChars || '∅',
        label: 'Company type',
        detail: typeEntry ? typeEntry.label : 'Unknown type',
        positions: formatPos(bounds.type),
        tone: resolveTone('amber', typeSev),
        issueSeverity: typeSev,
      },
      {
        id: 'regNo',
        chars: regNoChars || '∅',
        label: 'Serial no.',
        detail: /^\d{6}$/.test(regNoChars) ? '6-digit ROC seq.' : 'Invalid length/chars',
        positions: formatPos(bounds.regNo),
        tone: resolveTone('sky', regNoSev),
        issueSeverity: regNoSev,
      },
    ];
  }

  if (result.entityKind === 'LLP') {
    const hasHyphen = value.includes('-');
    const [prefixRaw = '', numberRaw = ''] = value.split(/-(.*)/s) as [string, string];
    const prefixSpan: [number, number] = [0, prefixRaw.length];
    const numStart = hasHyphen ? prefixRaw.length + 1 : prefixRaw.length;
    const numSpan: [number, number] = [numStart, numStart + numberRaw.length];

    const prefixSev = highestIssueForSpan(result.issues, prefixSpan);
    const numSev = highestIssueForSpan(result.issues, numSpan);
    const sepSev = hasHyphen ? null : highestIssueForSpan(result.issues, [prefixRaw.length, prefixRaw.length]);

    return [
      {
        id: 'llp-prefix',
        chars: prefixRaw || '∅',
        label: 'Prefix',
        detail: prefixRaw.length === 3 && /^[A-Z]+$/.test(prefixRaw) ? '3 letters' : 'Need 3 letters',
        positions: formatPos(prefixSpan),
        tone: resolveTone('blue', prefixSev),
        issueSeverity: prefixSev,
      },
      {
        id: 'llp-sep',
        chars: hasHyphen ? '-' : '∅',
        label: 'Separator',
        detail: hasHyphen ? 'Hyphen' : 'Missing "-"',
        positions: hasHyphen ? `Pos ${prefixRaw.length + 1}` : 'Expected',
        tone: resolveTone('neutral', sepSev),
        issueSeverity: sepSev,
      },
      {
        id: 'llp-num',
        chars: numberRaw || '∅',
        label: 'Sequence no.',
        detail: numberRaw.length === 4 && /^\d+$/.test(numberRaw) ? '4 digits' : 'Need 4 digits',
        positions: formatPos(numSpan),
        tone: resolveTone('emerald', numSev),
        issueSeverity: numSev,
      },
    ];
  }

  if (result.entityKind === 'Foreign Company (FCRN)') {
    const prefixSev = highestIssueForSpan(result.issues, [0, 1]);
    const numSev = highestIssueForSpan(result.issues, [1, value.length]);
    return [
      {
        id: 'fcrn-prefix',
        chars: value.slice(0, 1) || '∅',
        label: 'Prefix',
        detail: 'Foreign entity',
        positions: 'Pos 1',
        tone: resolveTone('amber', prefixSev),
        issueSeverity: prefixSev,
      },
      {
        id: 'fcrn-num',
        chars: value.slice(1) || '∅',
        label: 'Registration no.',
        detail: 'FCRN sequence',
        positions: formatPos([1, value.length]),
        tone: resolveTone('sky', numSev),
        issueSeverity: numSev,
      },
    ];
  }

  return [];
}

/** Static preview example of L17110MH1973PLC019786 for empty state & reference modal. */
export const EXAMPLE_CIN_SEGMENTS: DecodedSegment[] = [
  {
    id: 'ex-listing',
    chars: 'L',
    label: 'Listing',
    detail: 'Listed / Unlisted',
    positions: 'Pos 1',
    tone: 'blue',
    issueSeverity: null,
  },
  {
    id: 'ex-nic',
    chars: '17110',
    label: 'NIC Code',
    detail: 'Industry (5 digits)',
    positions: 'Pos 2–6',
    tone: 'slate',
    issueSeverity: null,
  },
  {
    id: 'ex-state',
    chars: 'MH',
    label: 'State / ROC',
    detail: 'Maharashtra (Mumbai)',
    positions: 'Pos 7–8',
    tone: 'emerald',
    issueSeverity: null,
  },
  {
    id: 'ex-year',
    chars: '1973',
    label: 'Year',
    detail: 'Incorporation year',
    positions: 'Pos 9–12',
    tone: 'violet',
    issueSeverity: null,
  },
  {
    id: 'ex-type',
    chars: 'PLC',
    label: 'Type',
    detail: 'Public Limited',
    positions: 'Pos 13–15',
    tone: 'amber',
    issueSeverity: null,
  },
  {
    id: 'ex-reg',
    chars: '019786',
    label: 'Serial No.',
    detail: 'ROC sequence (6 digits)',
    positions: 'Pos 16–21',
    tone: 'sky',
    issueSeverity: null,
  },
];
