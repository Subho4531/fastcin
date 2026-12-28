import { describe, expect, it } from 'vitest';
import { normalizeLine } from '../normalizer';

describe('normalizeLine', () => {
  it('strips a UTF-8 BOM', () => {
    const out = normalizeLine('\uFEFFL17110MH1973PLC019786', 1);
    expect(out.value).toBe('L17110MH1973PLC019786');
    expect(out.notes.some((n) => n.severity === 'INFO')).toBe(true);
  });

  it('strips NBSP and zero-width characters', () => {
    const out = normalizeLine('L17110\u00A0MH1973\u200BPLC019786', 1);
    expect(out.value).toBe('L17110MH1973PLC019786');
  });

  it('normalizes unicode dashes to ASCII hyphen', () => {
    for (const dash of ['\u2013', '\u2014', '\u2212']) {
      expect(normalizeLine(`AAA${dash}1234`, 1).value).toBe('AAA-1234');
    }
  });

  it('strips surrounding quotes and trailing commas', () => {
    expect(normalizeLine('"AAA-1234",', 1).value).toBe('AAA-1234');
    expect(normalizeLine("'L17110MH1973PLC019786'", 1).value).toBe('L17110MH1973PLC019786');
  });

  it('uppercases the value', () => {
    expect(normalizeLine('aaa-1234', 1).value).toBe('AAA-1234');
    expect(normalizeLine('l17110mh1973plc019786', 1).value).toBe('L17110MH1973PLC019786');
  });

  it('strips list prefixes and notes the cleanup', () => {
    const cin = normalizeLine('CIN: L17110MH1973PLC019786', 1);
    expect(cin.value).toBe('L17110MH1973PLC019786');
    expect(cin.notes.some((n) => /prefix/i.test(n.message))).toBe(true);

    const llpin = normalizeLine('LLPIN: AAA-1234', 2);
    expect(llpin.value).toBe('AAA-1234');

    const numbered = normalizeLine('1. AAA-1234', 3);
    expect(numbered.value).toBe('AAA-1234');
  });

  it('trims whitespace and tabs', () => {
    expect(normalizeLine('  \tAAA-1234  ', 1).value).toBe('AAA-1234');
  });

  it('returns an empty value for blank lines', () => {
    expect(normalizeLine('   ', 4).value).toBe('');
    expect(normalizeLine('', 5).value).toBe('');
  });

  it('preserves the line number in notes', () => {
    const out = normalizeLine('CIN: AAA-1234', 42);
    expect(out.notes.every((n) => n.line === 42)).toBe(true);
  });
});
