/** Cross-field rules that no single segment check can catch. */
import type { ParsedIdentity, ValidationIssue } from './types';

export interface SemanticInput {
  listing: string;
  yearStr: string;
  typeCode: string;
  listingSpan: [number, number];
  yearSpan: [number, number];
  typeSpan: [number, number];
}

export function validateSemantics(input: SemanticInput, year: number | null): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const { listing, typeCode } = input;

  if (typeCode === 'OPC' && year !== null && year < 2013) {
    issues.push({
      segment: 'TYPE',
      severity: 'ERROR',
      span: input.typeSpan,
      message: `One Person Company (OPC) was introduced by the Companies Act, 2013; incorporation year ${year} is impossible.`,
    });
  }

  if (listing === 'L' && typeCode === 'OPC') {
    issues.push({
      segment: 'LISTING',
      severity: 'ERROR',
      span: input.listingSpan,
      message: 'A One Person Company cannot be listed; the listing flag must be U.',
    });
  }

  if (listing === 'L' && typeCode === 'PTC') {
    issues.push({
      segment: 'LISTING',
      severity: 'WARNING',
      span: input.listingSpan,
      message: 'Listed Private Limited companies are uncommon (usually only debt-listed).',
    });
  }

  const current = new Date().getFullYear();
  if (year !== null && year > current) {
    issues.push({
      segment: 'YEAR',
      severity: 'ERROR',
      span: input.yearSpan,
      message: `Incorporation year ${year} is in the future (today it is ${current}).`,
    });
  }

  return issues;
}

/** Re-exported shape check used by parsers that only need the year. */
export type { ParsedIdentity };
