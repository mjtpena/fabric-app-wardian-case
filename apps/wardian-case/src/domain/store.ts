import type { DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import type {
  Disclosure,
  DisclosureStatus,
  EmissionMethod,
  EmissionRecord,
  EmissionTarget,
  InventoryYear,
  Schema,
} from '../model';
import { PermissionError, RuleError } from './errors';
import { computeScopeTotals, needsRecalc } from './rules';

export interface WardianDataset {
  years: InventoryYear[];
  records: EmissionRecord[];
  targets: EmissionTarget[];
  disclosures: Disclosure[];
}

export async function loadWardianData(store: DataStore<Schema>): Promise<WardianDataset> {
  const [years, records, targets, disclosures] = await Promise.all([
    store.repo('InventoryYear').list(),
    store.repo('EmissionRecord').list(),
    store.repo('EmissionTarget').list(),
    store.repo('Disclosure').list(),
  ]);

  return {
    years: [...years].sort((a, b) => b.year - a.year),
    records: [...records].sort((a, b) => b.month.localeCompare(a.month)),
    targets: [...targets].sort((a, b) => a.scopeGroup.localeCompare(b.scopeGroup)),
    disclosures: [...disclosures].sort((a, b) => a.section.localeCompare(b.section)),
  };
}

export async function addEmissionRecord(
  store: DataStore<Schema>,
  caller: Person,
  input: {
    year: number;
    month: string;
    scope: number;
    category: string;
    method: EmissionMethod;
    activityAmount: number;
    activityUnit: string;
    factorKgPerUnit: number;
    dataQuality: number;
  },
): Promise<EmissionRecord> {
  if (![1, 2, 3].includes(input.scope)) throw new RuleError('Scope must be 1, 2, or 3.');
  if (!input.category.trim()) throw new RuleError('Category is required.');
  if (input.activityAmount < 0 || input.factorKgPerUnit < 0) {
    throw new RuleError('Amount and emission factor must be non-negative.');
  }
  if (input.dataQuality < 1 || input.dataQuality > 5) {
    throw new RuleError('Data quality tier must be 1–5.');
  }

  return store.repo('EmissionRecord').create({
    year: input.year,
    month: input.month,
    scope: input.scope,
    category: input.category.trim(),
    method: input.method,
    activityAmount: input.activityAmount,
    activityUnit: input.activityUnit.trim() || 'unit',
    factorKgPerUnit: input.factorKgPerUnit,
    dataQuality: input.dataQuality,
    enteredBySub: caller.sub,
  });
}

export async function deleteEmissionRecord(
  store: DataStore<Schema>,
  caller: Person,
  id: string,
): Promise<void> {
  if (!caller.isAdmin) {
    throw new PermissionError('Only the sustainability lead can delete emission records.');
  }
  await store.repo('EmissionRecord').remove(id);
}

export async function restateBaseYear(
  store: DataStore<Schema>,
  caller: Person,
  yearId: string,
): Promise<InventoryYear> {
  if (!caller.isAdmin) {
    throw new PermissionError('Only the sustainability lead can restate the base year.');
  }
  return store.repo('InventoryYear').update(yearId, { baseRestated: true });
}

export async function updateTargetRate(
  store: DataStore<Schema>,
  caller: Person,
  targetId: string,
  ratePctPerYear: number,
): Promise<EmissionTarget> {
  if (!caller.isAdmin) {
    throw new PermissionError('Only the sustainability lead can edit reduction targets.');
  }
  if (ratePctPerYear < 0 || ratePctPerYear > 25) {
    throw new RuleError('Annual reduction rate must be between 0% and 25%.');
  }
  return store.repo('EmissionTarget').update(targetId, { ratePctPerYear });
}

export async function saveDisclosure(
  store: DataStore<Schema>,
  caller: Person,
  id: string,
  patch: { body?: string; status?: DisclosureStatus },
): Promise<Disclosure> {
  const existing = await store.repo('Disclosure').get(id);
  if (!existing) throw new RuleError('Disclosure not found.');

  if (patch.status === 'published') {
    if (!caller.isAdmin) {
      throw new PermissionError('Only the sustainability lead can publish disclosures.');
    }
    // Rule 3: refuse to publish trend against an un-restated base year
    const [years, records] = await Promise.all([
      store.repo('InventoryYear').list(),
      store.repo('EmissionRecord').list(),
    ]);
    const currentYear = years.find((y) => y.year === existing.year);
    if (currentYear && !currentYear.baseRestated) {
      const baseRecords = records.filter((r) => r.year === currentYear.baseYear);
      const baseKg = computeScopeTotals(baseRecords).totalMarketKg;
      if (needsRecalc(baseKg, currentYear.structuralChangesKg)) {
        throw new RuleError(
          'Cannot publish trend disclosures while a structural change >= 5% awaits base-year restatement.',
        );
      }
    }
  } else if (existing.editorSub !== caller.sub && !caller.isAdmin) {
    throw new PermissionError('You can only edit your own disclosure drafts.');
  }

  return store.repo('Disclosure').update(id, patch);
}
