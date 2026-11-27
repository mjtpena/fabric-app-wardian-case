import { Callout, PageHeader, Section } from '@x10/shared/ui';

import {
  GAP_MIN_MONTHS,
  RATE_S12,
  RATE_S3,
  RECALC_THRESHOLD,
  SCOPE2_TARGET_METHOD,
} from '../domain/config';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-6">
      <PageHeader title="About Wardian Case" />

      <Section title="What it solves">
        <p className="text-sm leading-relaxed text-fg">
          Annual sustainability reports often live in spreadsheets with mixed methods: Scope 2
          appears once, spend-based estimates sit beside metered data, base years are never restated
          after acquisitions, and falling intensity hides rising absolute emissions. Wardian Case
          structures the GHG inventory under the Greenhouse Gas Protocol Corporate Standard.
        </p>
      </Section>

      <Section title="Rules & thresholds">
        <ul className="list-disc space-y-2 pl-5 text-sm text-fg">
          <li>
            <strong>Dual Scope 2:</strong> kg CO2e = <code className="font-mono">activityAmount × factorKgPerUnit</code>.
            Scope 2 is reported under both location and market methods; targets track{' '}
            <code className="font-mono">{SCOPE2_TARGET_METHOD}</code>.
          </li>
          <li>
            <strong>Linear contraction:</strong>{' '}
            <code className="font-mono">allowed(y) = baseKg × (1 − rate × (y − baseYear))</code>,
            defaulting to {RATE_S12}%/yr for Scopes 1+2 and {RATE_S3}%/yr for Scope 3.
          </li>
          <li>
            <strong>Base-year recalculation:</strong> Structural changes of at least{' '}
            <code className="font-mono">{Math.round(RECALC_THRESHOLD * 100)}%</code> of base-year
            emissions require restatement before trend disclosures can be published.
          </li>
          <li>
            <strong>Intensity vs absolute:</strong> Reports kg per FTE and kg per $M revenue,
            flagging decoupling whenever intensity falls while absolute emissions rise.
          </li>
          <li>
            <strong>Data quality & gaps:</strong> Computes kg-weighted mean quality tier (1–5),
            spend/estimated share, and flags categories reported in at least {GAP_MIN_MONTHS} months
            with missing months.
          </li>
        </ul>
      </Section>

      <Callout tone="info" title="Process support">
        Wardian Case supports GHG Protocol inventory preparation; it is not third-party assurance,
        regulatory filing, or legal advice.
      </Callout>
    </div>
  );
}
