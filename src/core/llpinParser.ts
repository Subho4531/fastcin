/**
 * LLPIN parsing: AAA-1234.
 *
 * An LLPIN encodes only the type (LLP) and a sequence number — it carries no
 * state/ROC code and no incorporation year, so those fields are reported as
 * "Not encoded in LLPIN" rather than guessed.
 */
import type { ParsedIdentity, ValidationIssue } from './types';
import { NOT_ENCODED_IN_LLPIN } from './types';

const PREFIX = /^[A-Z]+$/;
const NUMBER = /^\d+$/;

/** Common OCR confusions inside a digit run. */
const DIGIT_ERRORS: Record<string, string> = { O: '0', I: '1', l: '1', B: '8', S: '5', Z: '2' };

export function parseLlpin(rawValue: string): ParsedIdentity {
  const value = rawValue.trim();
  const issues: ValidationIssue[] = [];

  const [prefixRaw = '', numberRaw = ''] = value.split(/-(.*)/s) as [string, string];
  const hasHyphen = value.includes('-');

  if (!hasHyphen) {
    const hyphenAt = /^[A-Z]*/.exec(value)?.[0].length ?? 0;
    issues.push({
      segment: 'FORMAT',
      severity: 'ERROR',
      span: [hyphenAt, hyphenAt],
      message: 'LLPIN must be a 3-letter prefix, a hyphen, then 4 digits (e.g. AAA-1234).',
    });
  }

  // Prefix
  if (prefixRaw.length !== 3) {
    issues.push({
      segment: 'FORMAT',
      severity: 'ERROR',
      span: [0, prefixRaw.length],
      message: `LLPIN prefix should be 3 letters but is ${prefixRaw.length}.`,
    });
  } else if (!PREFIX.test(prefixRaw)) {
    issues.push({
      segment: 'FORMAT',
      severity: 'ERROR',
      span: [0, 3],
      message: 'LLPIN prefix must be 3 letters.',
    });
  }

  // Number (offset by the hyphen when present)
  const numberStart = hasHyphen ? prefixRaw.length + 1 : prefixRaw.length;
  if (numberRaw.length !== 4) {
    issues.push({
      segment: 'FORMAT',
      severity: 'ERROR',
      span: [numberStart, numberStart + numberRaw.length],
      message: `LLPIN number should be 4 digits but is ${numberRaw.length}.`,
    });
  } else if (!NUMBER.test(numberRaw)) {
    const hints = [...numberRaw]
      .filter((ch) => DIGIT_ERRORS[ch] !== undefined)
      .map((ch) => `"${ch}" → "${DIGIT_ERRORS[ch]}"`);
    issues.push({
      segment: 'FORMAT',
      severity: 'ERROR',
      span: [numberStart, numberStart + numberRaw.length],
      message:
        hints.length > 0
          ? `LLPIN number must be 4 digits. Possible OCR error: ${hints.join(', ')}.`
          : 'LLPIN number must be 4 digits.',
    });
  }

  return {
    entityKind: 'LLP',
    listingStatus: 'Not Applicable',
    state: null,
    roc: null,
    stateDisplay: NOT_ENCODED_IN_LLPIN,
    year: null,
    yearDisplay: NOT_ENCODED_IN_LLPIN,
    companyType: 'Limited Liability Partnership',
    issues,
  };
}
