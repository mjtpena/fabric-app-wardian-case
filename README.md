# Wardian Case

A Greenhouse Gas Protocol inventory builder with dual Scope 2 reporting, linear contraction pathways, base-year recalculation checks, intensity-versus-absolute decoupling flags, and a printable annual report.

![Screenshot](apps/wardian-case/docs/screenshot.png)


## This repository

```text
apps/wardian-case/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem

Annual sustainability reports are often assembled in spreadsheets with mixed methods: Scope 2 appears once, spend-based estimates sit beside metered data, the base year is never restated after an acquisition, and falling intensity hides rising absolute emissions.

## What it looks like

A Victorian iron-and-glass botanical Wardian case rests on a cool slate sill, stratifying Scope 1 near the soil, Scope 2 mid-glass, and Scope 3 in the upper canopy beside a ghost pane for the base year. Spend-based estimates cloud the glass while verified reductions clear toward crisp winter skylight.

- **Lenses:** Scope 1/2/3, Data quality, Scope 2 dual, Target pathway, Disclosures.
- **Tools:** Drill log (manual + CSV), Assay, Pathway, Disclosure desk, Core report, About.
- **Fallbacks:** Pure SVG centrepiece with a complete accessible List view of monthly tonnes and GHG records.

## Prerequisites

- Microsoft Fabric with the Fabric Apps workload enabled on a capacity
- Edit permission on the target workspace
- Node.js 20+

## Run locally

```bash
npm install
cd apps/wardian-case
npm run dev        # Demo mode (in-memory store, deterministic seed, persona switcher)
npm run dev:fabric # Connected to Microsoft Fabric
```

## Deploy

```bash
cd apps/wardian-case
npx rayfin up --workspace-id <id>
```

## Seed

```bash
cd apps/wardian-case
npm run seed:fabric -- --admin-email you@org.com
```

## How it works

| Entity | Key fields | Row security |
| --- | --- | --- |
| `InventoryYear` | `year`, `baseYear`, `headcount`, `revenueMusd`, `boundary`, `structuralChangesKg`, `baseRestated` | Read authenticated; admin writes enforced in domain |
| `EmissionRecord` | `year`, `month`, `scope`, `category`, `method`, `activityAmount`, `factorKgPerUnit`, `dataQuality`, `enteredBySub` | Create/update `claims.sub.eq(item.enteredBySub)`; read authenticated; admin delete in domain |
| `EmissionTarget` | `year`, `scopeGroup`, `baseKg`, `ratePctPerYear`, `method` | Read authenticated; admin writes enforced in domain |
| `Disclosure` | `year`, `section`, `body`, `status`, `editorSub` | Create/update/delete `claims.sub.eq(item.editorSub)`; admin publish & base-year check in domain |

## Known limits

- Admin-only target edits, record deletion, and disclosure publication are enforced in `src/domain/store.ts`.

## Later

- Automated utility-bill ingestion via Fabric Data Pipelines.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 12.8 – Wardian Case

**Blurb:** Replace fragile sustainability spreadsheets with a GHG Protocol inventory inside a Victorian glass Wardian case. Built for AI at Work, Wardian Case stratifies Scope 1, dual-reported Scope 2, and Scope 3 emissions beside a base-year ghost pane, clouds the glass when spend-based estimates dominate, enforces the 5% base-year recalculation gate before trend publication, tracks 4.2% and 2.5% linear contraction pathways, flags intensity-versus-absolute decoupling, and compiles a printable annual core report.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
