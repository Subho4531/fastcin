/**
 * Curated 6-ID sample batch matching the quick-start workspace prompt:
 * - Listed company (L17110MH1973PLC019786)
 * - FileSure's own real CIN Easter egg (U62013MH2023PTC411571)
 * - Feb 2026 ROC code MR (U74999MR2026PTC123456)
 * - Valid LLPIN (AAA-1234)
 * - Warning L+PTC (L74999MH2020PTC123456)
 * - Broken CIN with invalid ROC code ZZ (U74999ZZ2019PTC123456)
 */
export const FILESURE_CIN = 'U62013MH2023PTC411571';

export const SAMPLE_BATCH_IDS = [
  'L17110MH1973PLC019786',
  FILESURE_CIN,
  'U74999MR2026PTC123456',
  'AAA-1234',
  'L74999MH2020PTC123456',
  'U74999ZZ2019PTC123456',
] as const;

export const SAMPLE_BATCH = SAMPLE_BATCH_IDS.join('\n');
export const SAMPLE_BATCH_COUNT = SAMPLE_BATCH_IDS.length;
