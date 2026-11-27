import { decimal, entity, int, role, set, uuid } from '@microsoft/rayfin-core';

export type ScopeGroup = 's12' | 's3';
export type Scope2Method = 'location' | 'market';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create')
@role('authenticated', 'update')
@role('authenticated', 'delete')
export class EmissionTarget {
  @uuid()
  id!: string;

  @int()
  year!: number;

  @set('s12', 's3')
  scopeGroup!: ScopeGroup;

  @decimal()
  baseKg!: number;

  @decimal()
  ratePctPerYear!: number;

  @set('location', 'market')
  method!: Scope2Method;
}
