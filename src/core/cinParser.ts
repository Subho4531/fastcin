/**
 * CIN parsing: positional decode with anchor recovery.
 *
 * Format (21 chars): LPPPUUYYYYTTTNNNNNN
 *   [0]    listing (L|U)
 *   [1,6)  NIC activity code (5 digits)
 *   [6,8)  MCA ROC code
 *   [8,12) incorporation year
 *   [12,15) company type
 *   [15,21) registration number
 */
import { lookupCompanyType } from './registries/companyTypes';
import { lookupRoc } from './registries/rocCodes';
import { validateSemantics } from './semanticValidator';
import type { ParsedIdentity, ValidationIssue } from './types';

const OPTIONS: Record<'listing' | 'nic' | 'state' | 'year' | 'type' | 'regNo', [number, number]> = {
  listing: [0, 1],
  nic: [1, 6],
  state: [6, 8],
  year: [8, 12],
  type: [12, 15],
  regNo: [15, 21],
};

type Field = keyof typeof OPTIONS;
type Bounds = Record<Field, [number, number]>;

const FIELDS: Field[] = ['listing', 'nic', 'state', 'year', 'type', 'regNo'];
const EXPECTED: Record<Field, number> = { listing: 1, nic: 5, state: 2, year: 4, type: 3, regNo: 6 };
const LABELS: Record<Field, string> = {
  listing: 'listing flag',
  nic: 'NIC activity code',
  state: 'state/ROC code',
  year: 'year',
  type: 'company type',
  regNo: 'registration number',
};
const SEGMENTS: Record<Field, ValidationIssue['segment']> = {
  listing: 'LISTING',
  nic: 'NIC',
  state: 'STATE/ROC',
  year: 'YEAR',
  type: 'TYPE',
  regNo: 'REG_NO',
};

const HOMOGLYPHS: Record<string, string> = { I: '1', O: '0', S: '5', B: '8', Z: '2', G: '6', Q: '0' };
const LETTERS = /^[A-Z]+$/;

function slice(value: string, [start, end]: [number, number]): string {
  return value.slice(start, Math.min(end, value.length));
}

function anchorRecovery(value: string): Bounds {
  const len = value.length;

  // Year: first 4 consecutive digits inside [6, 12).
  let yearStart = 8;
  const yearRegionEnd = Math.min(12, len);
  for (let i = 6; i + 4 <= yearRegionEnd; i += 1) {
    if (/^\d{4}$/.test(value.slice(i, i + 4))) {
      yearStart = i;
      break;
    }
  }
  const year: [number, number] = [yearStart, yearStart + 4];

  // Company type: 3 letters immediately after the year.
  const type: [number, number] = [yearStart + 4, Math.min(yearStart + 7, len)];

  // State: 2 letters immediately before the year (minimum one digit for NIC).
  const stateStart = Math.min(Math.max(yearStart - 2, 3), yearStart);
  const state: [number, number] = [stateStart, yearStart];

  const nic: [number, number] = [1, stateStart];
  const listing: [number, number] = [0, 1];
  const regNo: [number, number] = [type[1], len];

  return { listing, nic, state, year, type, regNo };
}

/**
 * Expand the first field whose *length* is wrong by one character, shifting
 * later fields right. Content errors (a letter where a digit belongs) are not
 * off-by-one problems and must not move the anchors.
 */
function repairBounds(value: string, bounds: Bounds): Bounds {
  const offender = FIELDS.find(
    (f) => slice(value, bounds[f]).length !== EXPECTED[f] && f !== 'listing',
  );
  if (!offender || offender === 'regNo') return bounds;

  const next: Bounds = { ...bounds };
  for (const f of FIELDS) {
    if (f === offender) next[f] = [next[f][0], next[f][1] + 1];
    else if (bounds[f][0] >= bounds[offender][1]) next[f] = [next[f][0] + 1, next[f][1] + 1];
  }
  return next;
}

function fieldError(value: string, field: Field, span: [number, number]): string | null {
  const text = slice(value, span);
  const label = LABELS[field];
  const expected = EXPECTED[field];

  if (text.length !== expected) {
    return `${label} should be ${expected} character${expected === 1 ? '' : 's'} but is ${text.length}.`;
  }

  switch (field) {
    case 'listing':
      return text === 'L' || text === 'U' ? null : 'listing flag must be L (listed) or U (unlisted).';
    case 'nic':
      return /^\d{5}$/.test(text) ? null : homoglyphHint(text, `${label} must be 5 digits.`);
    case 'state':
      return LETTERS.test(text) ? null : `${label} must be 2 letters.`;
    case 'year':
      return /^\d{4}$/.test(text) ? null : homoglyphHint(text, `${label} must be 4 digits.`);
    case 'type':
      return LETTERS.test(text) ? null : `${label} must be 3 letters.`;
    case 'regNo':
      return /^\d{6}$/.test(text) ? null : homoglyphHint(text, `${label} must be 6 digits.`);
  }
}

/** Turn an OCR-looking letter inside a numeric field into a hint. */
function homoglyphHint(text: string, base: string): string {
  const hints = [...text]
    .filter((ch) => /[A-Z]/.test(ch) && HOMOGLYPHS[ch] !== undefined)
    .map((ch) => `"${ch}" → "${HOMOGLYPHS[ch]}"`);
  return hints.length > 0
    ? `${base} Possible OCR error: ${hints.join(', ')}.`
    : base;
}

export function parseCin(rawValue: string): ParsedIdentity {
  const value = rawValue.trim();
  const issues: ValidationIssue[] = [];

  let bounds: Bounds = anchorRecovery(value);

  for (let i = 0; i < 2; i += 1) {
    const repaired = repairBounds(value, bounds);
    if (repaired === bounds) break;
    bounds = repaired;
  }

  if (value.length !== 21) {
    issues.push({
      segment: 'LENGTH',
      severity: 'INFO',
      span: [0, value.length],
      message: `CIN should be 21 characters but is ${value.length}; anchored on the year and company type.`,
    });
  }

  for (const field of FIELDS) {
    const message = fieldError(value, field, bounds[field]);
    if (message) {
      issues.push({
        segment: SEGMENTS[field],
        severity: 'ERROR',
        span: bounds[field],
        message,
      });
    }
  }

  const stateCode = slice(value, bounds.state);
  const yearText = slice(value, bounds.year);
  const typeCode = slice(value, bounds.type);
  const listing = slice(value, bounds.listing);

  const year = /^\d{4}$/.test(yearText) ? Number(yearText) : null;
  const rocEntry = lookupRoc(stateCode);
  const typeEntry = lookupCompanyType(typeCode);

  if (!rocEntry && LETTERS.test(stateCode)) {
    issues.push({
      segment: 'STATE/ROC',
      severity: 'ERROR',
      span: bounds.state,
      message: `"${stateCode}" is not a recognised MCA ROC code.`,
    });
  }

  if (!typeEntry && LETTERS.test(typeCode)) {
    issues.push({
      segment: 'TYPE',
      severity: 'ERROR',
      span: bounds.type,
      message: `"${typeCode}" is not a recognised company type code.`,
    });
  }

  issues.push(
    ...validateSemantics(
      {
        listing,
        yearStr: yearText,
        typeCode,
        listingSpan: bounds.listing,
        yearSpan: bounds.year,
        typeSpan: bounds.type,
      },
      year,
    ),
  );

  return {
    entityKind: 'Company',
    listingStatus: listing === 'L' ? 'Listed' : listing === 'U' ? 'Unlisted' : null,
    state: rocEntry?.state ?? null,
    roc: rocEntry?.roc ?? null,
    stateDisplay: rocEntry ? `${rocEntry.state} (${rocEntry.roc})` : 'Unknown',
    year,
    yearDisplay: year !== null ? String(year) : 'Unknown',
    companyType: typeEntry?.label ?? null,
    issues,
  };
}
