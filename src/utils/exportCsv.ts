import type { ParseResult } from '@/core/types';

/** Excel formula-injection guard: prefix risky leading characters with `'`. */
export function sanitizeCell(value: string | number | null): string {
  if (value === null) return '';
  const text = String(value);
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

function csvField(value: string | number | null): string {
  const text = sanitizeCell(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const HEADER = [
  'Line',
  'Identifier',
  'Status',
  'Entity kind',
  'Listing',
  'State',
  'ROC',
  'Year',
  'Company type',
  'Errors',
  'Warnings',
  'Notes',
  'Duplicate of line',
] as const;

const bySeverity = (r: ParseResult, severity: 'ERROR' | 'WARNING' | 'INFO') =>
  r.issues
    .filter((issue) => issue.severity === severity)
    .map((issue) => `[${issue.segment}] ${issue.message}`)
    .join(' | ');

export function toCsv(results: ParseResult[]): string {
  const rows = results.map((r) => [
    r.line,
    r.value,
    r.status,
    r.entityKind,
    r.listingStatus,
    r.state,
    r.roc,
    r.year,
    r.companyType,
    bySeverity(r, 'ERROR'),
    bySeverity(r, 'WARNING'),
    bySeverity(r, 'INFO'),
    r.duplicateOf,
  ]);
  return [HEADER as readonly (string | number | null)[], ...rows]
    .map((row) => row.map(csvField).join(','))
    .join('\r\n');
}

export function toJson(results: ParseResult[]): string {
  return JSON.stringify({ exportedAt: new Date().toISOString(), results }, null, 2);
}

export function download(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

const stamp = () => new Date().toISOString().slice(0, 10);

export function exportCsv(results: ParseResult[]): void {
  // UTF-8 BOM so Excel opens non-ASCII state names correctly.
  download(`fastcin-results-${stamp()}.csv`, `\uFEFF${toCsv(results)}`, 'text/csv;charset=utf-8');
}

export function exportJson(results: ParseResult[]): void {
  download(`fastcin-results-${stamp()}.json`, toJson(results), 'application/json');
}
