/** MCA company-type codes as they appear in the TYPE segment of a CIN. */

export interface CompanyTypeEntry {
  /** Human-readable description. */
  label: string;
  /** True when the entity is an LLP (LLP type code is also used in LLPINs). */
  isLlp?: boolean;
}

export const COMPANY_TYPES: Readonly<Record<string, CompanyTypeEntry>> = {
  PTC: { label: 'Private Limited' },
  PLC: { label: 'Public Limited' },
  OPC: { label: 'One Person Company' },
  NPL: { label: 'Section 8 / Not-for-Profit' },
  GOI: { label: 'Government of India' },
  SGC: { label: 'State Government Company' },
  FTC: { label: 'Foreign Company' },
  FLC: { label: 'Subsidiary of Foreign Company' },
  ULL: { label: 'Public Unlisted Limited' },
  LLP: { label: 'Limited Liability Partnership', isLlp: true },
  FLL: { label: 'Foreign Limited Liability Partnership', isLlp: true },
};

/** Resolve a company-type code, case-insensitively. */
export function lookupCompanyType(code: string): CompanyTypeEntry | undefined {
  return COMPANY_TYPES[code.toUpperCase()];
}
