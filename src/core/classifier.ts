/** Routes a normalized value to the parser that can diagnose it best. */

export type IdentityKind = 'CIN' | 'LLPIN' | 'FCRN' | 'UNKNOWN';

const FCRN = /^F\d{5}$/;
const CIN_SHAPE = /^[A-Z0-9]{19,23}$/;

export function classify(value: string): IdentityKind {
  if (FCRN.test(value)) return 'FCRN';
  // Anything hyphenated is treated as an LLPIN so it gets segment diagnostics.
  if (value.includes('-')) return 'LLPIN';
  if (CIN_SHAPE.test(value)) return 'CIN';
  if (value.length >= 5 && value.length <= 10) return 'LLPIN';
  return 'UNKNOWN';
}
