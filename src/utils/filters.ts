import type { ParseResult } from '@/core/types';

/** UI-only view state; never part of the frozen `core/` contract. */
export type FilterKey = 'all' | 'valid' | 'warnings' | 'invalid' | 'duplicates';

export function matchesFilter(result: ParseResult, filter: FilterKey): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'valid':
      return result.status === 'Valid Format';
    case 'warnings':
      return result.status === 'Valid with Warning';
    case 'invalid':
      return result.status === 'Invalid';
    case 'duplicates':
      return result.duplicateOf !== null;
  }
}

/** Case-insensitive search across the identifier, decoded fields, and every message. */
export function matchesQuery(result: ParseResult, query: string): boolean {
  if (query === '') return true;
  const haystack = [
    result.value,
    result.raw,
    result.entityKind,
    result.stateDisplay,
    result.yearDisplay,
    result.listingStatus ?? '',
    result.companyType ?? '',
    result.status,
    ...result.issues.map((issue) => issue.message),
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(query);
}

export function filterResults(
  results: ParseResult[],
  filter: FilterKey,
  query: string,
): ParseResult[] {
  const needle = query.trim().toLowerCase();
  return results.filter((r) => matchesFilter(r, filter) && matchesQuery(r, needle));
}
