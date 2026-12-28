import { describe, expect, it } from 'vitest';

import { parseBatch } from '../index';
import type { ValidityStatus } from '../types';

/**
 * Characterization suite for the PRD §3.3 mandatory edge-case matrix and the
 * normalization limits documented in README.md. Each row pins the exact status,
 * decoded fields, and offending segment so a regression cannot quietly pass.
 */
interface MatrixCase {
  name: string;
  input: string;
  value?: string;
  status: ValidityStatus;
  entityKind?: string;
  stateDisplay?: string;
  yearDisplay?: string;
  segments?: string[];
  infoSegments?: string[];
}

const MATRIX: MatrixCase[] = [
  // §3.3 MCA ROC codes (not ISO state codes)
  { name: 'valid listed CIN', input: 'L17110MH1973PLC019786', status: 'Valid Format', entityKind: 'Company', stateDisplay: 'Maharashtra (ROC Mumbai)', yearDisplay: '1973' },
  { name: 'PN Pune', input: 'U17110PN2020PLC000001', status: 'Valid Format', stateDisplay: 'Maharashtra (ROC Pune)' },
  { name: 'TZ Coimbatore', input: 'U17110TZ2020PLC000001', status: 'Valid Format', stateDisplay: 'Tamil Nadu (ROC Coimbatore)' },
  { name: 'LH Ladakh', input: 'U17110LH2020PLC000001', status: 'Valid Format', stateDisplay: 'Ladakh (ROC Jammu)' },
  { name: 'legacy CT', input: 'U17110CT2010PLC000001', status: 'Valid Format', stateDisplay: 'Chhattisgarh (ROC Chhattisgarh)' },
  { name: 'legacy CG', input: 'U17110CG2010PLC000001', status: 'Valid Format', stateDisplay: 'Chhattisgarh (ROC Chhattisgarh)' },
  { name: 'legacy OR', input: 'U17110OR2010PLC000001', status: 'Valid Format', stateDisplay: 'Odisha (ROC Cuttack)' },
  { name: 'legacy OD', input: 'U17110OD2010PLC000001', status: 'Valid Format', stateDisplay: 'Odisha (ROC Cuttack)' },
  { name: 'legacy TG', input: 'U17110TG2010PLC000001', status: 'Valid Format', stateDisplay: 'Telangana (ROC Hyderabad)' },
  { name: 'legacy TS', input: 'U17110TS2010PLC000001', status: 'Valid Format', stateDisplay: 'Telangana (ROC Hyderabad)' },
  { name: 'legacy UR', input: 'U17110UR2010PLC000001', status: 'Valid Format', stateDisplay: 'Uttarakhand (ROC Uttarakhand)' },
  { name: 'legacy UT', input: 'U17110UT2010PLC000001', status: 'Valid Format', stateDisplay: 'Uttarakhand (ROC Uttarakhand)' },
  { name: 'Feb 2026 DC', input: 'U74999DC2026PTC000001', status: 'Valid Format', stateDisplay: 'Delhi (ROC Delhi-II)' },
  { name: 'Feb 2026 UW', input: 'U74999UW2026PTC000001', status: 'Valid Format', stateDisplay: 'Uttar Pradesh (ROC UP-II (Noida))' },
  { name: 'Feb 2026 MR', input: 'U74999MR2026PTC000001', status: 'Valid Format', stateDisplay: 'Maharashtra (ROC Mumbai-II)' },
  { name: 'Feb 2026 ME', input: 'U74999ME2026PTC000001', status: 'Valid Format', stateDisplay: 'Maharashtra (ROC Nagpur)' },
  { name: 'Feb 2026 WR', input: 'U74999WR2026PTC000001', status: 'Valid Format', stateDisplay: 'West Bengal (ROC Kolkata-II)' },
  { name: 'unknown ROC code', input: 'U74999ZZ2019PTC123456', status: 'Invalid', stateDisplay: 'Unknown', segments: ['STATE/ROC'] },

  // §3.3 malformed LLPIN routing + honest decoding
  { name: 'valid LLPIN', input: 'AAA-1234', status: 'Valid Format', entityKind: 'LLP', stateDisplay: 'Not encoded in LLPIN', yearDisplay: 'Not encoded in LLPIN' },
  { name: 'short hyphenated prefix', input: 'AA-1234', status: 'Invalid', entityKind: 'LLP', segments: ['FORMAT'] },
  { name: 'short hyphenated sequence', input: 'AAA-123', status: 'Invalid', entityKind: 'LLP', segments: ['FORMAT'] },
  { name: 'missing hyphen', input: 'AAA1234', status: 'Invalid', entityKind: 'LLP', segments: ['FORMAT'] },

  // §3.3 CIN anchor recovery
  { name: '20-char short REG_NO', input: 'U74999MH2020PTC12345', status: 'Invalid', stateDisplay: 'Maharashtra (ROC Mumbai)', yearDisplay: '2020', segments: ['REG_NO'], infoSegments: ['LENGTH'] },
  { name: '22-char long REG_NO', input: 'U74999MH2020PTC1234567', status: 'Invalid', segments: ['REG_NO'], infoSegments: ['LENGTH'] },
  { name: '19-char short REG_NO', input: 'U74999MH2020PTC1234', status: 'Invalid', segments: ['REG_NO'], infoSegments: ['LENGTH'] },
  { name: '23-char long REG_NO', input: 'U74999MH2020PTC12345678', status: 'Invalid', segments: ['REG_NO'], infoSegments: ['LENGTH'] },

  // §3.3 cross-field semantic rules
  { name: 'OPC before 2013', input: 'U74999MH2012OPC123456', status: 'Invalid', segments: ['TYPE'] },
  { name: 'listed OPC', input: 'L74999MH2015OPC123456', status: 'Invalid', segments: ['LISTING'] },
  { name: 'listed PTC warning', input: 'L74999MH2015PTC123456', status: 'Valid with Warning', segments: ['LISTING'] },
  { name: 'future year', input: 'U74999MH2099PTC123456', status: 'Invalid', segments: ['YEAR'] },
  { name: 'state/year mismatch is not hard-failed', input: 'U74999TG2010PTC123456', status: 'Valid Format' },
  { name: 'NIC homoglyph O for 0', input: 'U7O999MH2019PTC123456', status: 'Invalid', segments: ['NIC'] },
  { name: 'unknown type', input: 'U74999MH2020XYZ123456', status: 'Invalid', segments: ['TYPE'] },

  // §3.3 FCRN
  { name: 'foreign company FCRN', input: 'F12345', status: 'Valid Format', entityKind: 'Foreign Company (FCRN)', stateDisplay: 'Not encoded in FCRN', yearDisplay: 'Not encoded in FCRN' },

  // §3.1 dirty paste normalization + limits
  { name: 'BOM + prefix + quotes + comma', input: '\uFEFF1. CIN: "L17110MH1973PLC019786,"', value: 'L17110MH1973PLC019786', status: 'Valid Format' },
  { name: 'zero-width + unicode dash', input: '\u200BAAA\u20141234\u200C', value: 'AAA-1234', status: 'Valid Format' },
  { name: 'internal whitespace', input: 'U74999 MH 2020 PTC 123456', value: 'U74999MH2020PTC123456', status: 'Valid Format' },
  { name: 'trailing period', input: 'L17110MH1973PLC019786.', value: 'L17110MH1973PLC019786', status: 'Valid Format' },
  { name: 'unstripped non-ASCII punctuation (limit)', input: 'L17110MH1973PLC019786¡', status: 'Invalid', entityKind: 'Unknown', segments: ['FORMAT'] },
  { name: 'parenthetical annotation (limit)', input: 'U74999MH2020PTC123456 (ACTIVE)', status: 'Invalid', entityKind: 'Unknown', segments: ['FORMAT'] },
];

describe('PRD §3.3 mandatory edge-case matrix', () => {
  for (const c of MATRIX) {
    it(c.name, () => {
      const [r] = parseBatch(c.input).results;
      expect(r).toBeDefined();
      expect(r!.status).toBe(c.status);
      if (c.value !== undefined) expect(r!.value).toBe(c.value);
      if (c.entityKind !== undefined) expect(r!.entityKind).toBe(c.entityKind);
      if (c.stateDisplay !== undefined) expect(r!.stateDisplay).toBe(c.stateDisplay);
      if (c.yearDisplay !== undefined) expect(r!.yearDisplay).toBe(c.yearDisplay);
      if (c.segments !== undefined) {
        expect(r!.issues.filter((i) => i.severity === 'ERROR' || i.severity === 'WARNING').map((i) => i.segment)).toEqual(
          expect.arrayContaining(c.segments),
        );
        if (c.infoSegments !== undefined) {
          expect(r!.issues.filter((i) => i.severity === 'INFO').map((i) => i.segment)).toEqual(
            expect.arrayContaining(c.infoSegments),
          );
        }
        for (const issue of r!.issues) {
          expect(issue.span[0]).toBeGreaterThanOrEqual(0);
          expect(issue.span[1]).toBeLessThanOrEqual(r!.value.length);
          expect(issue.span[1]).toBeGreaterThanOrEqual(issue.span[0]);
        }
      }
    });
  }

  it('preserves line numbers, ignores blanks, and flags duplicates without dropping rows', () => {
    const batch = parseBatch('\nAAA-1234\n\nAAA-1234\n');
    expect(batch.results.map((r) => r.line)).toEqual([2, 4]);
    expect(batch.results[1]?.duplicateOf).toBe(2);
    expect(batch.summary).toEqual({ total: 2, valid: 2, warnings: 0, invalid: 0, duplicates: 1 });
  });
});

describe('performance budget characterization', () => {
  const makeLines = (n: number, fn: (i: number) => string) =>
    Array.from({ length: n }, (_, i) => fn(i)).join('\n');

  it('parses 10,000 clean CINs under 250 ms', () => {
    const input = makeLines(10_000, (i) => `U74999MH2020PTC${String(i).padStart(6, '0')}`);
    const start = performance.now();
    const batch = parseBatch(input);
    expect(performance.now() - start).toBeLessThan(250);
    expect(batch.summary.valid).toBe(10_000);
  });

  it('parses 10,000 off-by-one anchor-recovery CINs under 250 ms', () => {
    const input = makeLines(10_000, (i) =>
      i % 2 === 0
        ? `U74999MH2020PTC${String(i).padStart(5, '0')}`
        : `U74999MH2020PTC${String(i).padStart(7, '0')}`,
    );
    const start = performance.now();
    const batch = parseBatch(input);
    expect(performance.now() - start).toBeLessThan(250);
    expect(batch.summary.invalid).toBe(10_000);
  });
});
