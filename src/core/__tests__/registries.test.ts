import { describe, expect, it } from 'vitest';
import { COMPANY_TYPES, lookupCompanyType } from '../registries/companyTypes';
import { ROC_CODES, formatStateRoc, lookupRoc } from '../registries/rocCodes';

describe('MFA ROC registry', () => {
  it('covers all 36 states and union territories', () => {
    const states = new Set(Object.values(ROC_CODES).map((e) => e.state));
    // 28 states + 8 union territories = 36
    expect(states.size).toBeGreaterThanOrEqual(36);
  });

  it('decodes ISO state codes', () => {
    expect(lookupRoc('MH')).toMatchObject({ state: 'Maharashtra', roc: 'ROC Mumbai' });
    expect(lookupRoc('KA')).toMatchObject({ state: 'Karnataka' });
  });

  it('decodes MCA-specific ROC codes PN, TZ, LH', () => {
    expect(formatStateRoc('PN')).toBe('Maharashtra (ROC Pune)');
    expect(formatStateRoc('TZ')).toBe('Tamil Nadu (ROC Coimbatore)');
    expect(formatStateRoc('LH')).toBe('Ladakh (ROC Jammu)');
  });

  it('decodes the five Feb 2026 ROC codes', () => {
    expect(formatStateRoc('DC')).toBe('Delhi (ROC Delhi-II)');
    expect(formatStateRoc('UW')).toBe('Uttar Pradesh (ROC UP-II (Noida))');
    expect(formatStateRoc('MR')).toBe('Maharashtra (ROC Mumbai-II)');
    expect(formatStateRoc('ME')).toBe('Maharashtra (ROC Nagpur)');
    expect(formatStateRoc('WR')).toBe('West Bengal (ROC Kolkata-II)');
  });

  it('decodes legacy/new pairs', () => {
    for (const [legacy, next] of [
      ['CT', 'CG'],
      ['OR', 'OD'],
      ['TS', 'TG'],
      ['UR', 'UT'],
    ] as const) {
      const a = lookupRoc(legacy);
      const b = lookupRoc(next);
      expect(a).toBeDefined();
      expect(b).toBeDefined();
      expect(a?.state).toBe(b?.state);
      expect(a?.legacy).toBe(true);
      expect(b?.legacy).toBeUndefined();
    }
  });

  it('is case-insensitive and returns undefined for unknown codes', () => {
    expect(lookupRoc('mh')).toBeDefined();
    expect(lookupRoc('ZZ')).toBeUndefined();
    expect(formatStateRoc('ZZ')).toBeNull();
  });
});

describe('company type registry', () => {
  it('labels every type required by the PRD', () => {
    expect(lookupCompanyType('PTC')?.label).toBe('Private Limited');
    expect(lookupCompanyType('PLC')?.label).toBe('Public Limited');
    expect(lookupCompanyType('OPC')?.label).toBe('One Person Company');
    expect(lookupCompanyType('NPL')?.label).toBe('Section 8 / Not-for-Profit');
    expect(lookupCompanyType('GOI')?.label).toBe('Government of India');
    expect(lookupCompanyType('SGC')?.label).toBe('State Government Company');
    expect(lookupCompanyType('FTC')?.label).toBe('Foreign Company');
  });

  it('flags LLP-family codes', () => {
    expect(lookupCompanyType('LLP')?.isLlp).toBe(true);
    expect(lookupCompanyType('PTC')?.isLlp).toBeUndefined();
  });

  it('is case-insensitive', () => {
    expect(lookupCompanyType('ptc')?.label).toBe('Private Limited');
    expect(COMPANY_TYPES.PTC).toBeDefined();
  });
});
