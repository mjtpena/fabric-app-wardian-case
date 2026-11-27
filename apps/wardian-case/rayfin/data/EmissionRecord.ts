import { date, decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type EmissionMethod = 'location' | 'market' | 'spend' | 'activity';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.enteredBySub),
})
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.enteredBySub),
  exclude: ['enteredBySub'],
})
@role('authenticated', 'delete')
export class EmissionRecord {
  @uuid()
  id!: string;

  @int()
  year!: number;

  @date()
  month!: Date;

  @int()
  scope!: number;

  @text({ min: 1, max: 40 })
  category!: string;

  @set('location', 'market', 'spend', 'activity')
  method!: EmissionMethod;

  @decimal()
  activityAmount!: number;

  @text({ min: 1, max: 20 })
  activityUnit!: string;

  @decimal()
  factorKgPerUnit!: number;

  @int()
  dataQuality!: number;

  @text({ min: 1, max: 60 })
  enteredBySub!: string;
}
