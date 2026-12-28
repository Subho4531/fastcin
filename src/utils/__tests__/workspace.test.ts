import { describe, expect, it } from 'vitest';

import { parseBatch } from '@/core';
import { FILESURE_CIN, SAMPLE_BATCH, SAMPLE_BATCH_IDS } from '@/data/sampleBatch';
import { decomposeIdentifier } from '@/utils/cinSegments';
import { sanitizeCell, toCsv } from '@/utils/exportCsv';

describe('workspace helpers', () => {
  it('parses the curated 6-ID sample batch with expected mix', () => {
    const batch = parseBatch(SAMPLE_BATCH);
    expect(batch.summary.total).toBe(SAMPLE_BATCH_IDS.length);
    expect(batch.summary.total).toBe(6);
    expect(batch.summary.valid).toBe(4);
    expect(batch.summary.warnings).toBe(1);
    expect(batch.summary.invalid).toBe(1);
    expect(batch.results.some((r) => r.value === FILESURE_CIN && r.status === 'Valid Format')).toBe(
      true,
    );
  });

  it('breaks down a valid CIN into 6 color-coded segments', () => {
    const [result] = parseBatch('L17110MH1973PLC019786').results;
    expect(result).toBeDefined();
    const segments = decomposeIdentifier(result!);
    expect(segments.map((s) => s.chars)).toEqual(['L', '17110', 'MH', '1973', 'PLC', '019786']);
    expect(segments.every((s) => s.issueSeverity === null)).toBe(true);
  });

  it('marks broken and warning CIN segments with matching severity', () => {
    const invalid = parseBatch('U74999ZZ2019PTC123456').results[0]!;
    const invalidSegs = decomposeIdentifier(invalid);
    expect(invalidSegs.find((s) => s.id === 'state')?.issueSeverity).toBe('ERROR');

    const warning = parseBatch('L74999MH2020PTC123456').results[0]!;
    const warningSegs = decomposeIdentifier(warning);
    expect(warningSegs.find((s) => s.id === 'listing')?.issueSeverity).toBe('WARNING');
  });

  it('breaks down LLPIN into prefix, separator, and sequence', () => {
    const [result] = parseBatch('AAA-1234').results;
    const segments = decomposeIdentifier(result!);
    expect(segments.map((s) => s.chars)).toEqual(['AAA', '-', '1234']);
  });

  it('sanitizes formula-injection characters in CSV export', () => {
    expect(sanitizeCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(sanitizeCell('+cmd')).toBe("'+cmd");
    expect(sanitizeCell('-10')).toBe("'-10");
    expect(sanitizeCell('@evil')).toBe("'@evil");
    const batch = parseBatch('=cmd|calc');
    const csv = toCsv(batch.results);
    expect(csv).toContain("'=CMD|CALC");
  });
});
