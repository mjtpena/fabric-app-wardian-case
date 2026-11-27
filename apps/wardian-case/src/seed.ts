import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { EmissionMethod, Schema } from './model';
import { RATE_S12, RATE_S3 } from './domain/config';
import { computeScopeTotals } from './domain/rules';

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CatSpec {
  scope: 1 | 2 | 3;
  category: string;
  method: EmissionMethod;
  unit: string;
  baseAmount: number;
  currAmount: number;
  factor: number;
  quality: number;
  /** Optional missing months in current year to create category gaps */
  missingMonths?: number[];
}

const CATEGORIES: CatSpec[] = [
  // Scope 1 (absolute rises in current year to demonstrate decoupling)
  { scope: 1, category: 'Office heating gas', method: 'activity', unit: 'kWh', baseAmount: 14000, currAmount: 16800, factor: 0.184, quality: 1 },
  { scope: 1, category: 'Service fleet fuel', method: 'activity', unit: 'L', baseAmount: 1800, currAmount: 2200, factor: 2.31, quality: 1 },
  // Scope 2 (dual reported: location & market)
  { scope: 2, category: 'Purchased electricity', method: 'location', unit: 'kWh', baseAmount: 42000, currAmount: 45000, factor: 0.385, quality: 1 },
  { scope: 2, category: 'Purchased electricity', method: 'market', unit: 'kWh', baseAmount: 42000, currAmount: 45000, factor: 0.145, quality: 1 },
  // Scope 3 (largely spend-based, plus 2 category gaps in current year)
  { scope: 3, category: 'Cloud & IT services', method: 'spend', unit: 'USD', baseAmount: 28000, currAmount: 31500, factor: 0.34, quality: 4 },
  { scope: 3, category: 'Business travel', method: 'spend', unit: 'USD', baseAmount: 19000, currAmount: 21000, factor: 0.52, quality: 4, missingMonths: [11, 12] },
  { scope: 3, category: 'Purchased hardware', method: 'spend', unit: 'USD', baseAmount: 15000, currAmount: 16200, factor: 0.48, quality: 4 },
  { scope: 3, category: 'Employee commuting', method: 'activity', unit: 'km', baseAmount: 22000, currAmount: 24500, factor: 0.14, quality: 3, missingMonths: [10, 11, 12] },
  { scope: 3, category: 'Upstream freight', method: 'spend', unit: 'USD', baseAmount: 9500, currAmount: 10400, factor: 0.61, quality: 5 },
  { scope: 3, category: 'Office waste & water', method: 'activity', unit: 'kg', baseAmount: 1200, currAmount: 1150, factor: 0.45, quality: 2 },
];

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const rng = createRng(12082026);
  const currentYearNum = ctx.now.getUTCFullYear();
  const baseYearNum = currentYearNum - 2;

  const yearRepo = store.repo('InventoryYear');
  const recRepo = store.repo('EmissionRecord');
  const targetRepo = store.repo('EmissionTarget');
  const discRepo = store.repo('Disclosure');

  // Generate monthly records for base year and current year (approx 235 records across 2 years,
  // plus granular site splits so total ~ 240-300 fast deterministic records)
  const baseRecords = [];
  const currRecords = [];

  for (const yearNum of [baseYearNum, currentYearNum]) {
    const isCurrent = yearNum === currentYearNum;
    for (const cat of CATEGORIES) {
      for (let m = 1; m <= 12; m++) {
        if (isCurrent && cat.missingMonths?.includes(m)) continue;
        const seasonal = 1 + 0.12 * Math.sin(((m - 1) / 12) * Math.PI * 2);
        const jitter = 0.94 + rng() * 0.12;
        const amt = Number(((isCurrent ? cat.currAmount : cat.baseAmount) * seasonal * jitter).toFixed(1));
        const rec = await recRepo.create({
          year: yearNum,
          month: new Date(Date.UTC(yearNum, m - 1, 1)).toISOString(),
          scope: cat.scope,
          category: cat.category,
          method: cat.method,
          activityAmount: amt,
          activityUnit: cat.unit,
          factorKgPerUnit: cat.factor,
          dataQuality: cat.quality,
          enteredBySub: cat.scope === 3 ? 'demo-steward' : 'demo-admin',
        });
        if (isCurrent) currRecords.push(rec);
        else baseRecords.push(rec);
      }
    }
  }

  const baseTotals = computeScopeTotals(baseRecords);
  // Structural change of 6.1% of base year pending recalculation
  const structuralChangesKg = Number((baseTotals.totalMarketKg * 0.061).toFixed(1));

  await yearRepo.create({
    year: baseYearNum,
    baseYear: baseYearNum,
    headcount: 96,
    revenueMusd: 18.4,
    boundary: 'Operational control — Northbrook Labs HQ & two regional hubs',
    structuralChangesKg: 0,
    baseRestated: true,
  });

  await yearRepo.create({
    year: currentYearNum,
    baseYear: baseYearNum,
    headcount: 120,
    revenueMusd: 26.8,
    boundary: 'Operational control — Northbrook Labs HQ, two regional hubs, plus acquired Caldera Lab',
    structuralChangesKg,
    baseRestated: false,
  });

  await targetRepo.create({
    year: currentYearNum,
    scopeGroup: 's12',
    baseKg: Number((baseTotals.scope1Kg + baseTotals.scope2MarketKg).toFixed(1)),
    ratePctPerYear: RATE_S12,
    method: 'market',
  });

  await targetRepo.create({
    year: currentYearNum,
    scopeGroup: 's3',
    baseKg: Number(baseTotals.scope3Kg.toFixed(1)),
    ratePctPerYear: RATE_S3,
    method: 'market',
  });

  const disclosures: Array<{ section: string; status: 'draft' | 'reviewed'; body: string }> = [
    {
      section: 'Organisational boundary',
      status: 'reviewed',
      body: 'Northbrook Labs reports under the GHG Protocol Corporate Standard using the operational control approach across all leased offices and service fleet.',
    },
    {
      section: 'Scope 1 & 2 methodology',
      status: 'reviewed',
      body: 'Scope 1 natural gas and fleet fuel are metered (Tier 1). Scope 2 electricity is dual-reported under both location-based grid averages and market-based renewable certificates.',
    },
    {
      section: 'Scope 3 screening & quality',
      status: 'draft',
      body: 'Scope 3 categories rely primarily on spend-based EEIO factors (Tier 4). Two categories (business travel and commuting) have late-quarter reporting gaps under remediation.',
    },
    {
      section: 'Base-year recalculation policy',
      status: 'draft',
      body: 'Structural changes exceeding 5% of base-year emissions trigger restatement. The Caldera Lab acquisition (+6.1%) is pending restatement sign-off before trend publication.',
    },
    {
      section: 'Targets & annual progress',
      status: 'draft',
      body: 'Linear contraction pathways follow 4.2% per year for Scopes 1+2 (market-based) and 2.5% per year for Scope 3 against the restated base year.',
    },
  ];

  for (const d of disclosures) {
    await discRepo.create({
      year: currentYearNum,
      section: d.section,
      body: d.body,
      status: d.status,
      editorSub: 'demo-admin',
    });
  }
}
