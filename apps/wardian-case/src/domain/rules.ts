import type { EmissionMethod, EmissionRecord, EmissionTarget, InventoryYear } from '../model';
import { GAP_MIN_MONTHS, RECALC_THRESHOLD, SCOPE2_TARGET_METHOD } from './config';

export interface ScopeTotals {
  scope1Kg: number;
  scope2LocationKg: number;
  scope2MarketKg: number;
  scope3Kg: number;
  /** Total using market-based Scope 2 (target basis) */
  totalMarketKg: number;
  /** Total using location-based Scope 2 */
  totalLocationKg: number;
}

export interface TargetStatus {
  scopeGroup: 's12' | 's3';
  baseKg: number;
  ratePctPerYear: number;
  allowedKg: number;
  actualKg: number;
  gapKg: number;
  onTrack: boolean;
  method: 'location' | 'market';
}

export interface IntensitySummary {
  kgPerFte: number;
  kgPerRevenueMusd: number;
  baseKgPerFte: number;
  baseKgPerRevenueMusd: number;
  intensityFalling: boolean;
  absoluteRising: boolean;
  decouplingFlag: boolean;
  summaryText: string;
}

export interface CategoryGap {
  scope: number;
  category: string;
  reportedMonths: number[];
  missingMonths: number[];
}

export interface DataQualitySummary {
  weightedMeanQuality: number;
  spendOrEstimatedShare: number;
  unverifiedCount: number;
  gaps: CategoryGap[];
}

export interface MonthlyTonnes {
  monthIndex: number; // 1..12
  label: string;
  scope1T: number;
  scope2MarketT: number;
  scope2LocationT: number;
  scope3T: number;
  totalMarketT: number;
}

export interface CsvParseResult {
  rows: Array<{
    month: string;
    scope: number;
    category: string;
    method: EmissionMethod;
    activityAmount: number;
    activityUnit: string;
    factorKgPerUnit: number;
    dataQuality: number;
  }>;
  errors: Array<{ line: number; message: string }>;
}

/**
 * Rule 1: kg CO2e = activityAmount * factorKgPerUnit.
 */
export function recordKg(r: Pick<EmissionRecord, 'activityAmount' | 'factorKgPerUnit'>): number {
  return r.activityAmount * r.factorKgPerUnit;
}

/**
 * Rule 1: Totals by scope, reporting Scope 2 under both location and market methods.
 */
export function computeScopeTotals(records: readonly EmissionRecord[]): ScopeTotals {
  let scope1Kg = 0;
  let scope2LocationKg = 0;
  let scope2MarketKg = 0;
  let scope3Kg = 0;

  for (const r of records) {
    const kg = recordKg(r);
    if (r.scope === 1) {
      scope1Kg += kg;
    } else if (r.scope === 2) {
      if (r.method === 'location') scope2LocationKg += kg;
      else if (r.method === 'market') scope2MarketKg += kg;
    } else if (r.scope === 3) {
      scope3Kg += kg;
    }
  }

  return {
    scope1Kg,
    scope2LocationKg,
    scope2MarketKg,
    scope3Kg,
    totalMarketKg: scope1Kg + scope2MarketKg + scope3Kg,
    totalLocationKg: scope1Kg + scope2LocationKg + scope3Kg,
  };
}

/**
 * Rule 2: Linear contraction allowance.
 * allowed(y) = baseKg * (1 - (ratePctPerYear / 100) * (y - baseYear))
 */
export function allowedKgForYear(
  baseKg: number,
  ratePctPerYear: number,
  year: number,
  baseYear: number,
): number {
  const years = Math.max(0, year - baseYear);
  const factor = Math.max(0, 1 - (ratePctPerYear / 100) * years);
  return baseKg * factor;
}

/**
 * Rule 2: Evaluate target status against actuals (using SCOPE2_TARGET_METHOD = market).
 */
export function evaluateTarget(
  target: EmissionTarget,
  totals: ScopeTotals,
  baseYear: number,
): TargetStatus {
  const method = target.method || SCOPE2_TARGET_METHOD;
  const allowedKg = allowedKgForYear(target.baseKg, target.ratePctPerYear, target.year, baseYear);
  const actualKg =
    target.scopeGroup === 's12'
      ? totals.scope1Kg + (method === 'market' ? totals.scope2MarketKg : totals.scope2LocationKg)
      : totals.scope3Kg;
  const gapKg = actualKg - allowedKg;
  return {
    scopeGroup: target.scopeGroup,
    baseKg: target.baseKg,
    ratePctPerYear: target.ratePctPerYear,
    allowedKg,
    actualKg,
    gapKg,
    onTrack: actualKg <= allowedKg,
    method,
  };
}

/**
 * Rule 3: Base-year recalculation check.
 * True when |structuralChangesKg| / baseKg >= RECALC_THRESHOLD (5%).
 */
export function needsRecalc(baseKg: number, structuralChangesKg: number): boolean {
  if (baseKg <= 0) return false;
  return Math.abs(structuralChangesKg) / baseKg >= RECALC_THRESHOLD;
}

/**
 * Rule 4: Intensity per FTE & per $M revenue, plus decoupling flag
 * when intensity falls while absolute emissions rise.
 */
export function computeIntensity(
  currentTotals: ScopeTotals,
  baseTotals: ScopeTotals,
  currentYear: InventoryYear,
  baseYearInfo: InventoryYear,
): IntensitySummary {
  const kgPerFte =
    currentYear.headcount > 0 ? currentTotals.totalMarketKg / currentYear.headcount : 0;
  const kgPerRevenueMusd =
    currentYear.revenueMusd > 0 ? currentTotals.totalMarketKg / currentYear.revenueMusd : 0;

  const baseKgPerFte =
    baseYearInfo.headcount > 0 ? baseTotals.totalMarketKg / baseYearInfo.headcount : 0;
  const baseKgPerRevenueMusd =
    baseYearInfo.revenueMusd > 0 ? baseTotals.totalMarketKg / baseYearInfo.revenueMusd : 0;

  const intensityFalling =
    (baseKgPerFte > 0 && kgPerFte < baseKgPerFte) ||
    (baseKgPerRevenueMusd > 0 && kgPerRevenueMusd < baseKgPerRevenueMusd);
  const absoluteRising = currentTotals.totalMarketKg > baseTotals.totalMarketKg;
  const decouplingFlag = intensityFalling && absoluteRising;

  const summaryText = decouplingFlag
    ? `Decoupling flag: intensity fell (${(kgPerRevenueMusd / 1000).toFixed(2)} vs ${(baseKgPerRevenueMusd / 1000).toFixed(2)} t/$M) while absolute emissions rose (${(currentTotals.totalMarketKg / 1000).toFixed(1)} vs ${(baseTotals.totalMarketKg / 1000).toFixed(1)} t CO2e).`
    : `Intensity ${(kgPerRevenueMusd / 1000).toFixed(2)} t/$M · Absolute ${(currentTotals.totalMarketKg / 1000).toFixed(1)} t CO2e.`;

  return {
    kgPerFte,
    kgPerRevenueMusd,
    baseKgPerFte,
    baseKgPerRevenueMusd,
    intensityFalling,
    absoluteRising,
    decouplingFlag,
    summaryText,
  };
}

/**
 * Rule 5: Data quality — kg-weighted mean of dataQuality, share of kg from spend/estimated,
 * and category gaps (category reported in >= 6 months with months missing).
 */
export function computeDataQuality(records: readonly EmissionRecord[]): DataQualitySummary {
  // Use market-based for Scope 2 so we don't double-count Scope 2 in quality averages
  const counted = records.filter((r) => !(r.scope === 2 && r.method === 'location'));
  let totalKg = 0;
  let weightedQ = 0;
  let spendOrEstKg = 0;
  let unverifiedCount = 0;

  const catMonths = new Map<string, { scope: number; category: string; months: Set<number> }>();

  for (const r of counted) {
    const kg = recordKg(r);
    totalKg += kg;
    weightedQ += kg * r.dataQuality;
    if (r.method === 'spend' || r.dataQuality >= 4) {
      spendOrEstKg += kg;
      unverifiedCount += 1;
    }

    const m = new Date(r.month).getUTCMonth() + 1;
    const key = `${r.scope}::${r.category}`;
    const entry = catMonths.get(key) ?? { scope: r.scope, category: r.category, months: new Set<number>() };
    entry.months.add(m);
    catMonths.set(key, entry);
  }

  const gaps: CategoryGap[] = [];
  for (const entry of catMonths.values()) {
    if (entry.months.size >= GAP_MIN_MONTHS && entry.months.size < 12) {
      const reportedMonths = [...entry.months].sort((a, b) => a - b);
      const missingMonths: number[] = [];
      for (let m = 1; m <= 12; m++) {
        if (!entry.months.has(m)) missingMonths.push(m);
      }
      gaps.push({
        scope: entry.scope,
        category: entry.category,
        reportedMonths,
        missingMonths,
      });
    }
  }
  gaps.sort((a, b) => a.scope - b.scope || a.category.localeCompare(b.category));

  return {
    weightedMeanQuality: totalKg > 0 ? weightedQ / totalKg : 0,
    spendOrEstimatedShare: totalKg > 0 ? spendOrEstKg / totalKg : 0,
    unverifiedCount,
    gaps,
  };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeMonthlyTonnes(records: readonly EmissionRecord[]): MonthlyTonnes[] {
  const buckets = Array.from({ length: 12 }, (_, i) => ({
    monthIndex: i + 1,
    label: MONTH_NAMES[i],
    scope1T: 0,
    scope2MarketT: 0,
    scope2LocationT: 0,
    scope3T: 0,
    totalMarketT: 0,
  }));

  for (const r of records) {
    const idx = new Date(r.month).getUTCMonth();
    if (idx < 0 || idx > 11) continue;
    const tonnes = recordKg(r) / 1000;
    if (r.scope === 1) buckets[idx].scope1T += tonnes;
    else if (r.scope === 2 && r.method === 'market') buckets[idx].scope2MarketT += tonnes;
    else if (r.scope === 2 && r.method === 'location') buckets[idx].scope2LocationT += tonnes;
    else if (r.scope === 3) buckets[idx].scope3T += tonnes;
  }

  for (const b of buckets) {
    b.totalMarketT = b.scope1T + b.scope2MarketT + b.scope3T;
  }

  return buckets;
}

/**
 * Parse CSV: month,scope,category,method,amount,unit,factor,quality
 */
export function parseEmissionCsv(csvText: string): CsvParseResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const rows: CsvParseResult['rows'] = [];
  const errors: CsvParseResult['errors'] = [];
  const validMethods = new Set<EmissionMethod>(['location', 'market', 'spend', 'activity']);

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const line = lines[i];
    if (i === 0 && line.toLowerCase().startsWith('month,')) continue;

    const parts = line.split(',').map((p) => p.trim());
    if (parts.length !== 8) {
      errors.push({ line: lineNo, message: `Expected 8 columns, got ${parts.length}.` });
      continue;
    }

    const [monthRaw, scopeRaw, category, methodRaw, amountRaw, unit, factorRaw, qualityRaw] = parts;
    const monthIso = /^\d{4}-\d{2}$/.test(monthRaw) ? `${monthRaw}-01T00:00:00Z` : monthRaw;
    if (Number.isNaN(Date.parse(monthIso))) {
      errors.push({ line: lineNo, message: `Invalid month "${monthRaw}" (use YYYY-MM).` });
      continue;
    }
    const scope = Number(scopeRaw);
    if (![1, 2, 3].includes(scope)) {
      errors.push({ line: lineNo, message: `Scope must be 1, 2, or 3 (got "${scopeRaw}").` });
      continue;
    }
    if (!validMethods.has(methodRaw as EmissionMethod)) {
      errors.push({ line: lineNo, message: `Invalid method "${methodRaw}".` });
      continue;
    }
    const activityAmount = Number(amountRaw);
    const factorKgPerUnit = Number(factorRaw);
    const dataQuality = Number(qualityRaw);
    if (!Number.isFinite(activityAmount) || activityAmount < 0) {
      errors.push({ line: lineNo, message: `Invalid amount "${amountRaw}".` });
      continue;
    }
    if (!Number.isFinite(factorKgPerUnit) || factorKgPerUnit < 0) {
      errors.push({ line: lineNo, message: `Invalid factor "${factorRaw}".` });
      continue;
    }
    if (!Number.isInteger(dataQuality) || dataQuality < 1 || dataQuality > 5) {
      errors.push({ line: lineNo, message: `Quality must be 1–5 (got "${qualityRaw}").` });
      continue;
    }

    rows.push({
      month: new Date(monthIso).toISOString(),
      scope,
      category,
      method: methodRaw as EmissionMethod,
      activityAmount,
      activityUnit: unit,
      factorKgPerUnit,
      dataQuality,
    });
  }

  return { rows, errors };
}
