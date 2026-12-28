/** Cleans dirty paste lines before classification and parsing. */
import type { Severity } from './types';

export interface NormalizationNote {
  line: number;
  severity: Severity;
  message: string;
}

export interface NormalizedLine {
  line: number;
  value: string;
  notes: NormalizationNote[];
}

const INVISIBLE = /[\uFEFF\u200B-\u200D\u2060]/g;
const NBSP = /\u00A0/g;
const DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g;
const LABEL_PREFIX = /^\s*(?:CIN|LLPIN)\s*:\s*/i;
const NUMBERED_PREFIX = /^\s*\d+[.)]\s+/;

export function normalizeLine(raw: string, line: number): NormalizedLine {
  const notes: NormalizationNote[] = [];
  const note = (message: string, severity: Severity = 'INFO') => {
    notes.push({ line, severity, message });
  };

  let value = raw;

  const withoutInvisibles = value.replace(INVISIBLE, '');
  if (withoutInvisibles !== value) {
    note('Removed invisible characters (BOM / zero-width).');
  }
  value = withoutInvisibles;

  const withSpaces = value.replace(NBSP, ' ');
  if (withSpaces !== value) {
    note('Replaced non-breaking spaces with normal spaces.');
  }
  value = withSpaces;

  const withDashes = value.replace(DASHES, '-');
  if (withDashes !== value) {
    note('Normalized a Unicode dash to "-".');
  }
  value = withDashes.toUpperCase();

  // Identifiers never contain internal whitespace; drop it when the remaining
  // characters are all part of an identifier alphabet.
  const compact = value.replace(/\s+/g, '');
  if (compact !== value && /^[A-Z0-9-]*$/.test(compact)) {
    value = compact;
    note('Removed internal whitespace.');
  }

  // A pasted list can carry stacked prefixes ("1. CIN: ..."); strip them all.
  for (let i = 0; i < 4; i += 1) {
    if (LABEL_PREFIX.test(value)) {
      value = value.replace(LABEL_PREFIX, '');
      note('Removed the list prefix (e.g. "CIN:").');
    } else if (NUMBERED_PREFIX.test(value)) {
      value = value.replace(NUMBERED_PREFIX, '');
      note('Removed the list prefix (e.g. "1.").');
    } else {
      break;
    }
  }

  const beforeTrim = value;
  // Strip surrounding quotes, trailing commas / semicolons / periods, and whitespace, repeatedly.
  for (;;) {
    const next = value.replace(/^[\s"'`]+/, '').replace(/[\s"'`,;.:]+$/, '');
    if (next === value) break;
    value = next;
  }
  if (value !== beforeTrim) {
    note('Removed surrounding quotes, commas, or whitespace.');
  }

  return { line, value: value.trim(), notes };
}
