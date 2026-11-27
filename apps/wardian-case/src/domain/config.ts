import type { EmissionMethod, Scope2Method } from '../model';

export const SCOPE2_TARGET_METHOD: Scope2Method = 'market';
export const RATE_S12 = 4.2; // % per year linear contraction
export const RATE_S3 = 2.5; // % per year linear contraction
export const RECALC_THRESHOLD = 0.05; // 5% of base year kg
export const GAP_MIN_MONTHS = 6; // category reported in >= 6 months with months missing

export const DATA_QUALITY_LABELS: Record<number, string> = {
  1: '1 — Metered / primary',
  2: '2 — Supplier-specific',
  3: '3 — Average activity',
  4: '4 — Spend-based',
  5: '5 — Proxy / estimated',
};

export const METHOD_LABELS: Record<EmissionMethod, string> = {
  location: 'Location-based',
  market: 'Market-based',
  spend: 'Spend-based',
  activity: 'Activity-based',
};

export const DISCLOSURE_SECTIONS = [
  'Organisational boundary',
  'Scope 1 & 2 methodology',
  'Scope 3 screening & quality',
  'Base-year recalculation policy',
  'Targets & annual progress',
] as const;
