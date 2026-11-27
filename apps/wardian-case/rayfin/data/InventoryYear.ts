import { boolean, decimal, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create')
@role('authenticated', 'update')
@role('authenticated', 'delete')
export class InventoryYear {
  @uuid()
  id!: string;

  @int()
  year!: number;

  @int()
  baseYear!: number;

  @int()
  headcount!: number;

  @decimal()
  revenueMusd!: number;

  @text({ min: 3, max: 200 })
  boundary!: string;

  @decimal()
  structuralChangesKg!: number;

  @boolean()
  baseRestated!: boolean;
}
