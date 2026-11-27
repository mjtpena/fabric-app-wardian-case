import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type EmissionMethod = 'location' | 'market' | 'spend' | 'activity';
export type ScopeGroup = 's12' | 's3';
export type Scope2Method = 'location' | 'market';
export type DisclosureStatus = 'draft' | 'reviewed' | 'published';

export const limits = {
  boundary: { min: 3, max: 200 },
  category: { min: 1, max: 40 },
  activityUnit: { min: 1, max: 20 },
  disclosureSection: { min: 1, max: 40 },
  disclosureBody: { min: 1, max: 1500 },
} as const;

export interface InventoryYear {
  id: string;
  year: number;
  baseYear: number;
  headcount: number;
  revenueMusd: number;
  boundary: string;
  structuralChangesKg: number;
  baseRestated: boolean;
}

export interface EmissionRecord {
  id: string;
  year: number;
  month: string;
  scope: number;
  category: string;
  method: EmissionMethod;
  activityAmount: number;
  activityUnit: string;
  factorKgPerUnit: number;
  dataQuality: number;
  enteredBySub: string;
}

export interface EmissionTarget {
  id: string;
  year: number;
  scopeGroup: ScopeGroup;
  baseKg: number;
  ratePctPerYear: number;
  method: Scope2Method;
}

export interface Disclosure {
  id: string;
  year: number;
  section: string;
  body: string;
  status: DisclosureStatus;
  editorSub: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  InventoryYear: InventoryYear;
  EmissionRecord: EmissionRecord;
  EmissionTarget: EmissionTarget;
  Disclosure: Disclosure;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  InventoryYear: {
    name: 'InventoryYear',
    fields: {
      id: 'uuid',
      year: 'int',
      baseYear: 'int',
      headcount: 'int',
      revenueMusd: 'decimal',
      boundary: 'text',
      structuralChangesKg: 'decimal',
      baseRestated: 'bool',
    },
  },
  EmissionRecord: {
    name: 'EmissionRecord',
    fields: {
      id: 'uuid',
      year: 'int',
      month: 'date',
      scope: 'int',
      category: 'text',
      method: 'text',
      activityAmount: 'decimal',
      activityUnit: 'text',
      factorKgPerUnit: 'decimal',
      dataQuality: 'int',
      enteredBySub: 'text',
    },
  },
  EmissionTarget: {
    name: 'EmissionTarget',
    fields: {
      id: 'uuid',
      year: 'int',
      scopeGroup: 'text',
      baseKg: 'decimal',
      ratePctPerYear: 'decimal',
      method: 'text',
    },
  },
  Disclosure: {
    name: 'Disclosure',
    fields: {
      id: 'uuid',
      year: 'int',
      section: 'text',
      body: 'text',
      status: 'text',
      editorSub: 'text',
    },
  },
};
