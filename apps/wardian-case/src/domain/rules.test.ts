import { describe, expect, it } from 'vitest';

import type { EmissionRecord, EmissionTarget, InventoryYear } from '../model';
import { RATE_S12, RATE_S3 } from './config';
import {
  allowedKgForYear,
  computeDataQuality,
  computeIntensity,
  computeScopeTotals,
  evaluateTarget,
  needsRecalc,
  parseEmissionCsv,
} from './rules';

function makeRec(overrides: Partial<EmissionRecord> & { id: string }): EmissionRecord {
  return {
    year: 2026,
    month: '2026-01-01T00:00:00Z',
    scope: 1,
    category: 'Natural gas',
    method: 'activity',
    activityAmount: 1000,
    activityUnit: 'kWh',
    factorKgPerUnit: 0.2,
    dataQuality: 1,
    enteredBySub: 'demo-admin',
    ...overrides,
  };
}

describe('Wardian Case GHG Protocol rules', () => {
  it('AC1: Scope 2 reports both location and market totals, and target tracking uses market', () => {
    const records: EmissionRecord[] = [
      makeRec({ id: 'r1', scope: 1, activityAmount: 1000, factorKgPerUnit: 1 }), // 1000 kg
      makeRec({ id: 'r2', scope: 2, method: 'location', activityAmount: 2000, factorKgPerUnit: 0.4 }), // 800 kg
      makeRec({ id: 'r3', scope: 2, method: 'market', activityAmount: 2000, factorKgPerUnit: 0.1 }), // 200 kg
      makeRec({ id: 'r4', scope: 3, method: 'spend', activityAmount: 500, factorKgPerUnit: 1 }), // 500 kg
    ];

    const totals = computeScopeTotals(records);
    expect(totals.scope2LocationKg).toBe(800);
    expect(totals.scope2MarketKg).toBe(200);
    expect(totals.totalMarketKg).toBe(1700);
    expect(totals.totalLocationKg).toBe(2300);

    const target: EmissionTarget = {
      id: 't1',
      year: 2026,
      scopeGroup: 's12',
      baseKg: 1500,
      ratePctPerYear: RATE_S12,
      method: 'market',
    };
    const status = evaluateTarget(target, totals, 2024);
    expect(status.actualKg).toBe(1200); // 1000 + 200 (market), NOT 1800 (location)
    expect(status.onTrack).toBe(true);
  });

  it('AC2: structural change of 4.9% does not require recalculation; 5.0% does', () => {
    expect(needsRecalc(100_000, 4_900)).toBe(false);
    expect(needsRecalc(100_000, 5_000)).toBe(true);
    expect(needsRecalc(100_000, -5_000)).toBe(true);
    expect(needsRecalc(100_000, 6_100)).toBe(true);
  });

  it('AC3: allowed(y) follows linear 4.2% path for scopes 1+2 and 2.5% for scope 3', () => {
    // 2 years after base year: 1 - 0.042 * 2 = 0.916
    expect(allowedKgForYear(100_000, RATE_S12, 2026, 2024)).toBeCloseTo(91_600, 6);
    // 2 years after base year: 1 - 0.025 * 2 = 0.95
    expect(allowedKgForYear(200_000, RATE_S3, 2026, 2024)).toBeCloseTo(190_000, 6);
  });

  it('AC4: falling intensity with rising absolute emissions sets decoupling flag and states both', () => {
    const baseYear: InventoryYear = {
      id: 'y1',
      year: 2024,
      baseYear: 2024,
      headcount: 100,
      revenueMusd: 20,
      boundary: 'Operational control',
      structuralChangesKg: 0,
      baseRestated: true,
    };
    const currYear: InventoryYear = {
      id: 'y2',
      year: 2026,
      baseYear: 2024,
      headcount: 120,
      revenueMusd: 28,
      boundary: 'Operational control',
      structuralChangesKg: 6100,
      baseRestated: false,
    };
    const baseTotals = {
      scope1Kg: 50_000,
      scope2LocationKg: 40_000,
      scope2MarketKg: 30_000,
      scope3Kg: 120_000,
      totalMarketKg: 200_000,
      totalLocationKg: 210_000,
    };
    const currTotals = {
      scope1Kg: 58_000,
      scope2LocationKg: 38_000,
      scope2MarketKg: 24_000,
      scope3Kg: 130_000,
      totalMarketKg: 212_000, // absolute rose from 200k to 212k
      totalLocationKg: 226_000,
    };

    const intensity = computeIntensity(currTotals, baseTotals, currYear, baseYear);
    expect(intensity.intensityFalling).toBe(true);
    expect(intensity.absoluteRising).toBe(true);
    expect(intensity.decouplingFlag).toBe(true);
    expect(intensity.summaryText).toMatch(/intensity fell/i);
    expect(intensity.summaryText).toMatch(/absolute emissions rose/i);
  });

  it('Rule 5: detects category gaps (>= 6 months reported, < 12) and parses CSV with row errors', () => {
    const records: EmissionRecord[] = Array.from({ length: 8 }, (_, i) =>
      makeRec({
        id: `m-${i}`,
        scope: 3,
        category: 'Business travel',
        method: 'spend',
        dataQuality: 4,
        month: `2026-${String(i + 1).padStart(2, '0')}-01T00:00:00Z`,
      }),
    );

    const dq = computeDataQuality(records);
    expect(dq.weightedMeanQuality).toBeCloseTo(4, 5);
    expect(dq.spendOrEstimatedShare).toBeCloseTo(1, 5);
    expect(dq.gaps).toHaveLength(1);
    expect(dq.gaps[0].missingMonths).toEqual([9, 10, 11, 12]);

    const parsed = parseEmissionCsv(
      'month,scope,category,method,amount,unit,factor,quality\n2026-01,1,Fleet,activity,100,L,2.31,1\nbad-date,9,X,nope,-5,u,1,9',
    );
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.errors).toHaveLength(1);
  });
});
