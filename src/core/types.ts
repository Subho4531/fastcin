/** Shared result shapes. Frozen contract for UI, server, and core parsers. */

export type EntityKind = 'Company' | 'LLP' | 'Foreign Company (FCRN)' | 'Unknown';

export type ValidityStatus = 'Valid Format' | 'Valid with Warning' | 'Invalid';

export type ListingStatus = 'Listed' | 'Unlisted' | 'Not Applicable' | null;

export type Severity = 'ERROR' | 'WARNING' | 'INFO';

export type IssueSegment =
  | 'LENGTH'
  | 'LISTING'
  | 'NIC'
  | 'STATE/ROC'
  | 'YEAR'
  | 'TYPE'
  | 'REG_NO'
  | 'FORMAT';

/** A single diagnostic. `span` is [start, end) in the normalized value. */
export interface ValidationIssue {
  segment: IssueSegment;
  severity: Severity;
  span: [start: number, end: number];
  message: string;
}

/** Display text used when an LLPIN does not encode a field. */
export const NOT_ENCODED_IN_LLPIN = 'Not encoded in LLPIN';

/** What a parser returns; index.ts adds line/raw/status/duplicate fields. */
export interface ParsedIdentity {
  entityKind: EntityKind;
  listingStatus: ListingStatus;
  state: string | null;
  roc: string | null;
  stateDisplay: string;
  year: number | null;
  yearDisplay: string;
  companyType: string | null;
  issues: ValidationIssue[];
}

export interface ParseResult {
  /** 1-based line number in the original paste. */
  line: number;
  /** The original, untouched line. */
  raw: string;
  /** Normalized value that was parsed. */
  value: string;
  entityKind: EntityKind;
  status: ValidityStatus;
  listingStatus: ListingStatus;
  /** Full state/UT name, or null. */
  state: string | null;
  /** Registrar of Companies name, or null. */
  roc: string | null;
  /** e.g. "Maharashtra (ROC Pune)", or `NOT_ENCODED_IN_LLPIN`. */
  stateDisplay: string;
  year: number | null;
  /** e.g. "1973", or `NOT_ENCODED_IN_LLPIN`. */
  yearDisplay: string;
  /** Human-readable company type, or null. */
  companyType: string | null;
  issues: ValidationIssue[];
  /** Line number where this value first appeared, if duplicated. */
  duplicateOf: number | null;
}

export interface BatchSummary {
  total: number;
  valid: number;
  warnings: number;
  invalid: number;
  duplicates: number;
}

export interface BatchResult {
  results: ParseResult[];
  summary: BatchSummary;
}
