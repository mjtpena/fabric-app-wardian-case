/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  {
    sub: 'demo-admin',
    name: 'Clara Lindholm',
    email: 'clara@example.com',
    isAdmin: true,
    role: 'Sustainability lead',
  },
  {
    sub: 'demo-steward',
    name: 'Jules Mercer',
    email: 'jules@example.com',
    isAdmin: false,
    role: 'Data steward',
  },
  {
    sub: 'demo-viewer',
    name: 'Haruto Sato',
    email: 'haruto@example.com',
    isAdmin: false,
    role: 'Viewer',
  },
];

export const config: AppConfig<Schema> = {
  appId: 'wardian-case',
  title: 'Wardian Case',
  tagline: 'Sustainability annual report',
  accent: 'ice',
  logoPaths: [
    'M4 20h16',
    'M5 20V10l7-6 7 6v10',
    'M12 4v16',
    'M5 10h14',
    'M8.5 17c0-2.5 1.5-4.5 3.5-5.5 2 1 3.5 3 3.5 5.5',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Case', end: true },
    { to: '/drill', label: 'Drill log' },
    { to: '/assay', label: 'Assay' },
    { to: '/pathway', label: 'Pathway' },
    { to: '/disclosures', label: 'Disclosure desk' },
    { to: '/report', label: 'Core report' },
    { to: '/about', label: 'About' },
  ],
};
