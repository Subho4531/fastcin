/** Placeholder — implemented in task 2 (specs/02-core-engine). */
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

// TODO(task 2, specs/02-core-engine): strip BOM/NBSP/zero-width, normalize
// unicode dashes, quotes, trailing commas, case and list prefixes; emit notes.
export function normalizeLine(_raw: string, _line: number): NormalizedLine {
  throw new Error('normalizeLine not implemented yet — task 2 (specs/02-core-engine)');
}
