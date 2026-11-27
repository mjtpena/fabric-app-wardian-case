import { AppMarker } from './AppMarker.js';
import { Disclosure } from './Disclosure.js';
import { EmissionRecord } from './EmissionRecord.js';
import { EmissionTarget } from './EmissionTarget.js';
import { InventoryYear } from './InventoryYear.js';
import { Person } from './Person.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  InventoryYear: InventoryYear;
  EmissionRecord: EmissionRecord;
  EmissionTarget: EmissionTarget;
  Disclosure: Disclosure;
};

export const schema = [
  Person,
  AppMarker,
  InventoryYear,
  EmissionRecord,
  EmissionTarget,
  Disclosure,
];
