import { entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type DisclosureStatus = 'draft' | 'reviewed' | 'published';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.editorSub),
})
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.editorSub),
  exclude: ['editorSub'],
})
@role('authenticated', 'delete', {
  policy: (claims, item) => claims.sub.eq(item.editorSub),
})
export class Disclosure {
  @uuid()
  id!: string;

  @int()
  year!: number;

  @text({ min: 1, max: 40 })
  section!: string;

  @text({ min: 1, max: 1500 })
  body!: string;

  @set('draft', 'reviewed', 'published')
  status!: DisclosureStatus;

  @text({ min: 1, max: 60 })
  editorSub!: string;
}
