/**
 * MCA Registrar of Companies codes.
 *
 * CINs encode MCA ROC codes, not ISO 3166-2 state codes. Several states have
 * legacy/new pairs (CT/CG, OR/OD, TG/TS, UR/UT) that must both decode, and MCA
 * adds non-ISO codes (PN, TZ, LH) plus a batch of codes effective 5 Feb 2026.
 */

export interface RocEntry {
  /** Full state / union-territory name. */
  state: string;
  /** Registrar of Companies name. */
  roc: string;
  /** Older code superseded by this one, if any. */
  legacy?: boolean;
}

export const ROC_CODES: Readonly<Record<string, RocEntry>> = {
  // Andaman & Nicobar Islands
  AN: { state: 'Andaman and Nicobar Islands', roc: 'ROC Andaman' },
  // Andhra Pradesh
  AP: { state: 'Andhra Pradesh', roc: 'ROC Vijayawada' },
  // Arunachal Pradesh
  AR: { state: 'Arunachal Pradesh', roc: 'ROC Arunachal Pradesh' },
  // Assam
  AS: { state: 'Assam', roc: 'ROC Guwahati' },
  // Bihar
  BR: { state: 'Bihar', roc: 'ROC Patna' },
  // Chandigarh
  CH: { state: 'Chandigarh', roc: 'ROC Chandigarh' },
  // Chhattisgarh (new) / legacy CT
  CG: { state: 'Chhattisgarh', roc: 'ROC Chhattisgarh' },
  CT: { state: 'Chhattisgarh', roc: 'ROC Chhattisgarh', legacy: true },
  // Dadra & Nagar Haveli and Daman & Diu
  DN: { state: 'Dadra and Nagar Haveli and Daman and Diu', roc: 'ROC Ahmedabad' },
  // Delhi — existing ROC plus Delhi-II from 5 Feb 2026
  DL: { state: 'Delhi', roc: 'ROC Delhi' },
  DC: { state: 'Delhi', roc: 'ROC Delhi-II' },
  // Goa
  GA: { state: 'Goa', roc: 'ROC Goa' },
  // Gujarat
  GJ: { state: 'Gujarat', roc: 'ROC Ahmedabad' },
  // Haryana
  HR: { state: 'Haryana', roc: 'ROC Delhi' },
  // Himachal Pradesh
  HP: { state: 'Himachal Pradesh', roc: 'ROC Himachal Pradesh' },
  // Jammu & Kashmir
  JK: { state: 'Jammu and Kashmir', roc: 'ROC Jammu' },
  // Jharkhand
  JH: { state: 'Jharkhand', roc: 'ROC Jharkhand' },
  // Karnataka
  KA: { state: 'Karnataka', roc: 'ROC Bangalore' },
  // Kerala
  KL: { state: 'Kerala', roc: 'ROC Ernakulam' },
  // Ladakh — MCA-specific
  LH: { state: 'Ladakh', roc: 'ROC Jammu' },
  // Lakshadweep
  LD: { state: 'Lakshadweep', roc: 'ROC Ernakulam' },
  // Madhya Pradesh
  MP: { state: 'Madhya Pradesh', roc: 'ROC Gwalior' },
  // Maharashtra (ISO MH) plus MCA-specific PN (Pune), MR (Mumbai-II), ME (Nagpur)
  MH: { state: 'Maharashtra', roc: 'ROC Mumbai' },
  PN: { state: 'Maharashtra', roc: 'ROC Pune' },
  MR: { state: 'Maharashtra', roc: 'ROC Mumbai-II' },
  ME: { state: 'Maharashtra', roc: 'ROC Nagpur' },
  // Manipur
  MN: { state: 'Manipur', roc: 'ROC Shillong' },
  // Meghalaya
  ML: { state: 'Meghalaya', roc: 'ROC Shillong' },
  // Mizoram
  MZ: { state: 'Mizoram', roc: 'ROC Shillong' },
  // Nagaland
  NL: { state: 'Nagaland', roc: 'ROC Shillong' },
  // Odisha (new) / legacy OR
  OD: { state: 'Odisha', roc: 'ROC Cuttack' },
  OR: { state: 'Odisha', roc: 'ROC Cuttack', legacy: true },
  // Puducherry
  PY: { state: 'Puducherry', roc: 'ROC Chennai' },
  // Punjab
  PB: { state: 'Punjab', roc: 'ROC Chandigarh' },
  // Rajasthan
  RJ: { state: 'Rajasthan', roc: 'ROC Jaipur' },
  // Sikkim
  SK: { state: 'Sikkim', roc: 'ROC Sikkim' },
  // Tamil Nadu (ISO TN) plus MCA-specific TZ (Coimbatore)
  TN: { state: 'Tamil Nadu', roc: 'ROC Chennai' },
  TZ: { state: 'Tamil Nadu', roc: 'ROC Coimbatore' },
  // Telangana (new TG) / legacy TS
  TG: { state: 'Telangana', roc: 'ROC Hyderabad' },
  TS: { state: 'Telangana', roc: 'ROC Hyderabad', legacy: true },
  // Tripura
  TR: { state: 'Tripura', roc: 'ROC Agartala' },
  // Uttar Pradesh plus UW (UP-II / Noida, 5 Feb 2026)
  UP: { state: 'Uttar Pradesh', roc: 'ROC Kanpur' },
  UW: { state: 'Uttar Pradesh', roc: 'ROC UP-II (Noida)' },
  // Uttarakhand (new UT) / legacy UR
  UT: { state: 'Uttarakhand', roc: 'ROC Uttarakhand' },
  UR: { state: 'Uttarakhand', roc: 'ROC Uttarakhand', legacy: true },
  // West Bengal plus WR (Kolkata-II, 5 Feb 2026)
  WB: { state: 'West Bengal', roc: 'ROC Kolkata' },
  WR: { state: 'West Bengal', roc: 'ROC Kolkata-II' },
};

/** Resolve an MCA ROC code, case-insensitively. */
export function lookupRoc(code: string): RocEntry | undefined {
  return ROC_CODES[code.toUpperCase()];
}

/** Format the state display string used in results. */
export function formatStateRoc(code: string): string | null {
  const entry = lookupRoc(code);
  return entry ? `${entry.state} (${entry.roc})` : null;
}
