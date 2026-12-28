import { describe, expect, it } from 'vitest';
import { parseBatch } from '../index';
import type { ParseResult } from '../types';
import {
  FEB_2026_CIN,
  VALID_CIN,
  VALID_LLPIN,
  currentYear,
  makeCin,
} from './fixtures';

function parseOne(raw: string): ParseResult {
  const [result] = parseBatch(raw).results;
  if (!result) throw new Error(`no result for ${JSON.stringify(raw)}`);
  return result;
}

function segmentsWith(result: ParseResult, severity: 'ERROR' | 'WARNING') {
  return result.issues.filter((i) => i.severity === severity).map((i) => i.segment);
}

describe('valid identifiers', () => {
  it('decodes a valid CIN fully', () => {
    const r = parseOne(VALID_CIN);
    expect(r.status).toBe('Valid Format');
    expect(r.entityKind).toBe('Company');
    expect(r.listingStatus).toBe('Listed');
    expect(r.state).toBe('Maharashtra');
    expect(r.roc).toBe('ROC Mumbai');
    expect(r.stateDisplay).toBe('Maharashtra (ROC Mumbai)');
    expect(r.year).toBe(1973);
    expect(r.yearDisplay).toBe('1973');
    expect(r.companyType).toBe('Public Limited');
    expect(r.issues.filter((i) => i.severity === 'ERROR')).toHaveLength(0);
  });

  it('decodes a valid LLPIN but refuses to invent state/year', () => {
    const r = parseOne(VALID_LLPIN);
    expect(r.status).toBe('Valid Format');
    expect(r.entityKind).toBe('LLP');
    expect(r.listingStatus).toBe('Not Applicable');
    expect(r.companyType).toBe('Limited Liability Partnership');
    expect(r.stateDisplay).toBe('Not encoded in LLPIN');
    expect(r.yearDisplay).toBe('Not encoded in LLPIN');
  });

  it('decodes Feb 2026 ROC codes', () => {
    const r = parseOne(FEB_2026_CIN);
    expect(r.status).toBe('Valid Format');
    expect(r.roc).toBe('ROC Mumbai-II');
  });

  it('recognises a foreign entity FCRN', () => {
    const r = parseOne('F12345');
    expect(r.entityKind).toBe('Foreign Company (FCRN)');
    expect(r.status).toBe('Valid Format');
  });
});

describe('normalization then parsing', () => {
  it('parses a deliberately dirty line', () => {
    const r = parseOne('\uFEFF  cin:  l17110mh1973plc019786 , ');
    expect(r.value).toBe(VALID_CIN);
    expect(r.status).toBe('Valid Format');
    expect(r.issues.some((i) => i.severity === 'INFO')).toBe(true);
  });

  it('parses an LLPIN pasted with an en-dash', () => {
    expect(parseOne('aaa\u20131234').value).toBe(VALID_LLPIN);
    expect(parseOne('aaa\u20131234').status).toBe('Valid Format');
  });
});

describe('anchor recovery for off-by-one CINs', () => {
  it('names the short segment of a 20-char CIN instead of cascading', () => {
    // Missing one character from the registration number.
    const r = parseOne('U74999MH2020PTC12345');
    expect(r.status).toBe('Invalid');
    // Length is surfaced as an INFO note; exactly one segment gets an ERROR.
    expect(r.issues.some((i) => i.segment === 'LENGTH')).toBe(true);
    // Exactly one segment should be flagged as malformed; state/year/type still decode.
    expect(r.state).toBe('Maharashtra');
    expect(r.year).toBe(2020);
    expect(r.companyType).toBe('Private Limited');
    const errors = r.issues.filter((i) => i.severity === 'ERROR');
    expect(errors).toHaveLength(1);
    expect(errors[0]?.segment).toBe('REG_NO');
  });

  it('"U74999MH2020PTC1234567" (22 chars) flags only REG_NO', () => {
    const r = parseOne('U74999MH2020PTC1234567');
    const errors = r.issues.filter((i) => i.severity === 'ERROR');
    expect(errors).toHaveLength(1);
    expect(errors[0]?.segment).toBe('REG_NO');
    expect(r.year).toBe(2020);
  });
});

describe('LLPIN routing and segment diagnostics', () => {
  it('routes short hyphenated strings to the LLPIN parser', () => {
    for (const raw of ['AA-1234', 'AAA-123']) {
      const r = parseOne(raw);
      expect(r.entityKind).toBe('LLP');
      expect(r.status).toBe('Invalid');
      expect(r.issues.filter((i) => i.severity === 'ERROR').length).toBeGreaterThan(0);
      expect(r.issues.every((i) => i.segment !== 'FORMAT' || i.message.length > 0)).toBe(true);
    }
  });

  it('reports a missing hyphen at the right span', () => {
    const r = parseOne('AAA1234');
    const err = r.issues.find((i) => i.severity === 'ERROR');
    expect(err).toBeDefined();
    expect(err?.span[0]).toBe(3);
  });
});

describe('semantic rules', () => {
  it('errors on OPC incorporated before 2013', () => {
    const r = parseOne(makeCin({ year: '2010', type: 'OPC' }));
    expect(r.status).toBe('Invalid');
    expect(segmentsWith(r, 'ERROR')).toContain('TYPE');
    expect(r.issues.some((i) => i.message.includes('2013'))).toBe(true);
  });

  it('errors on listed OPC', () => {
    const r = parseOne(makeCin({ listing: 'L', type: 'OPC', year: '2020' }));
    expect(r.status).toBe('Invalid');
    expect(segmentsWith(r, 'ERROR')).toContain('LISTING');
  });

  it('warns (but stays valid) on listed private limited', () => {
    const r = parseOne(makeCin({ listing: 'L', type: 'PTC' }));
    expect(r.status).toBe('Valid with Warning');
    expect(segmentsWith(r, 'WARNING')).toContain('LISTING');
    expect(segmentsWith(r, 'ERROR')).toHaveLength(0);
  });

  it('errors on a future incorporation year', () => {
    const r = parseOne(makeCin({ year: String(currentYear() + 1) }));
    expect(r.status).toBe('Invalid');
    expect(segmentsWith(r, 'ERROR')).toContain('YEAR');
  });

  it('does not hard-fail a TG state with a pre-2014 year', () => {
    const r = parseOne(makeCin({ state: 'TG', year: '2012' }));
    expect(segmentsWith(r, 'ERROR')).toHaveLength(0);
    expect(r.status).not.toBe('Invalid');
  });

  it('errors on an unknown ROC code', () => {
    const r = parseOne(makeCin({ state: 'ZZ' }));
    expect(segmentsWith(r, 'ERROR')).toContain('STATE/ROC');
  });

  it('hints at homoglyphs when a NIC segment contains letters', () => {
    const r = parseOne(makeCin({ nic: '74I99' }));
    expect(segmentsWith(r, 'ERROR')).toContain('NIC');
    expect(r.issues.some((i) => /I.*1|1.*I/.test(i.message))).toBe(true);
  });
});

describe('batch handling', () => {
  it('ignores blank lines and preserves line numbers', () => {
    const { results } = parseBatch(`${VALID_CIN}\n\n   \n${VALID_LLPIN}\n`);
    expect(results.map((r) => r.line)).toEqual([1, 4]);
    expect(results.map((r) => r.value)).toEqual([VALID_CIN, VALID_LLPIN]);
  });

  it('flags duplicates with the first line number but keeps them', () => {
    const { results, summary } = parseBatch(`${VALID_LLPIN}\nAAA-9999\n${VALID_LLPIN}`);
    expect(results).toHaveLength(3);
    expect(results[0]?.duplicateOf).toBeNull();
    expect(results[2]?.duplicateOf).toBe(1);
    expect(results[2]?.raw).toBe(VALID_LLPIN);
    expect(summary.duplicates).toBe(1);
  });

  it('summarises counts', () => {
    const { summary } = parseBatch(
      [VALID_CIN, VALID_LLPIN, 'AA-1234', makeCin({ year: '2010', type: 'OPC' })].join('\n'),
    );
    expect(summary).toMatchObject({ total: 4, valid: 2, warnings: 0, invalid: 2, duplicates: 0 });
  });

  it('handles an empty paste', () => {
    const { results, summary } = parseBatch('');
    expect(results).toEqual([]);
    expect(summary.total).toBe(0);
  });
});

describe('performance', () => {
  it('parses 10,000 lines in under 250 ms', () => {
    const lines = Array.from({ length: 10_000 }, (_, i) =>
      makeCin({ regNo: String(100_000 + i) }),
    );
    const start = performance.now();
    const { results } = parseBatch(lines.join('\n'));
    const elapsed = performance.now() - start;
    expect(results).toHaveLength(10_000);
    expect(elapsed).toBeLessThan(250);
  });
});
