/**
 * Single entry point for parsing. Shared unchanged by the UI (inside a Web
 * Worker), the Vitest suite, and the ElysiaJS server.
 */
import { parseCin } from './cinParser';
import { classify } from './classifier';
import { parseLlpin } from './llpinParser';
import { normalizeLine } from './normalizer';
import type {
  BatchResult,
  BatchSummary,
  ParseResult,
  ParsedIdentity,
  ValidityStatus,
  ValidationIssue,
} from './types';
import { NOT_ENCODED_IN_LLPIN } from './types';

function statusOf(issues: ValidationIssue[]): ValidityStatus {
  if (issues.some((i) => i.severity === 'ERROR')) return 'Invalid';
  if (issues.some((i) => i.severity === 'WARNING')) return 'Valid with Warning';
  return 'Valid Format';
}

function parseFcrn(): ParsedIdentity {
  return {
    entityKind: 'Foreign Company (FCRN)',
    listingStatus: null,
    state: null,
    roc: null,
    stateDisplay: 'Not encoded in FCRN',
    year: null,
    yearDisplay: 'Not encoded in FCRN',
    companyType: 'Foreign Company',
    issues: [],
  };
}

function parseUnknown(value: string): ParsedIdentity {
  return {
    entityKind: 'Unknown',
    listingStatus: null,
    state: null,
    roc: null,
    stateDisplay: 'Unknown',
    year: null,
    yearDisplay: 'Unknown',
    companyType: null,
    issues: [
      {
        segment: 'FORMAT',
        severity: 'ERROR',
        span: [0, value.length],
        message:
          'Not a recognisable CIN (21 characters), LLPIN (AAA-1234), or FCRN (F12345).',
      },
    ],
  };
}

function parseValue(value: string): ParsedIdentity {
  switch (classify(value)) {
    case 'CIN':
      return parseCin(value);
    case 'LLPIN':
      return parseLlpin(value);
    case 'FCRN':
      return parseFcrn();
    case 'UNKNOWN':
      return parseUnknown(value);
  }
}

export function parseBatch(rawText: string): BatchResult {
  const results: ParseResult[] = [];
  const firstSeen = new Map<string, number>();
  const summary: BatchSummary = {
    total: 0,
    valid: 0,
    warnings: 0,
    invalid: 0,
    duplicates: 0,
  };

  const lines = rawText.split(/\r\n|\r|\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const line = i + 1;
    const normalized = normalizeLine(lines[i] ?? '', line);
    if (normalized.value === '') continue;

    const parsed = parseValue(normalized.value);
    const issues = [...normalized.notes.map((n) => ({
      segment: 'FORMAT' as const,
      severity: n.severity,
      span: [0, normalized.value.length] as [number, number],
      message: n.message,
    })), ...parsed.issues];

    const duplicateOf = firstSeen.get(normalized.value) ?? null;
    if (duplicateOf === null) {
      firstSeen.set(normalized.value, line);
    } else {
      issues.push({
        segment: 'FORMAT',
        severity: 'INFO',
        span: [0, normalized.value.length],
        message: `Duplicate — first seen on line ${duplicateOf}.`,
      });
    }

    const result: ParseResult = {
      line,
      raw: lines[i] ?? '',
      value: normalized.value,
      entityKind: parsed.entityKind,
      status: statusOf(issues),
      listingStatus: parsed.listingStatus,
      state: parsed.state,
      roc: parsed.roc,
      stateDisplay: parsed.stateDisplay,
      year: parsed.year,
      yearDisplay: parsed.yearDisplay,
      companyType: parsed.companyType,
      issues,
      duplicateOf,
    };

    results.push(result);
    summary.total += 1;
    if (result.status === 'Invalid') summary.invalid += 1;
    else if (result.status === 'Valid with Warning') summary.warnings += 1;
    else summary.valid += 1;
    if (duplicateOf !== null) summary.duplicates += 1;
  }

  return { results, summary };
}

export { NOT_ENCODED_IN_LLPIN };
export * from './types';
