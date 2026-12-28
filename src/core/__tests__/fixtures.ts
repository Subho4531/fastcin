/** Shared fixtures for the parser suite. */

export const VALID_CIN = 'L17110MH1973PLC019786';
export const VALID_CIN_NOTES = VALID_CIN.slice(0, 6); // L17110
export const VALID_LLPIN = 'AAA-1234';
export const FEB_2026_CIN = 'U74999MR2026PTC123456'; // Mumbai-II

/** Split a CIN into its six segments. */
export function segments(cin: string) {
  return {
    listing: cin.slice(0, 1),
    nic: cin.slice(1, 6),
    state: cin.slice(6, 8),
    year: cin.slice(8, 12),
    type: cin.slice(12, 15),
    regNo: cin.slice(15),
  };
}

/** Build a synthetic CIN from parts so tests read as intent. */
export function makeCin(parts: {
  listing?: string;
  nic?: string;
  state?: string;
  year?: string;
  type?: string;
  regNo?: string;
}): string {
  return [
    parts.listing ?? 'U',
    parts.nic ?? '74999',
    parts.state ?? 'MH',
    parts.year ?? '2020',
    parts.type ?? 'PTC',
    parts.regNo ?? '123456',
  ].join('');
}

export function currentYear(): number {
  return new Date().getFullYear();
}
