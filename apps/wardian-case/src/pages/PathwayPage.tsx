import { useCallback, useMemo, useState } from 'react';

import { SimpleBarChart } from '@x10/shared/charts';
import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Callout,
  DataState,
  PageHeader,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import {
  computeIntensity,
  computeScopeTotals,
  evaluateTarget,
  needsRecalc,
} from '../domain/rules';
import { loadWardianData, restateBaseYear } from '../domain/store';
import type { Schema } from '../model';

export function PathwayPage() {
  const { store, me } = useApp<Schema>();
  const loader = useCallback(() => loadWardianData(store), [store]);
  const state = useAsync(loader, [loader]);
  const { data, reload } = state;
  const [busy, setBusy] = useState(false);

  const currentYear = data?.years[0] ?? null;
  const baseYearInfo = useMemo(
    () => data?.years.find((y) => y.year === currentYear?.baseYear) ?? data?.years[1] ?? currentYear,
    [data, currentYear],
  );

  const currentTotals = useMemo(
    () =>
      computeScopeTotals(
        data && currentYear ? data.records.filter((r) => r.year === currentYear.year) : [],
      ),
    [data, currentYear],
  );
  const baseTotals = useMemo(
    () =>
      computeScopeTotals(
        data && baseYearInfo ? data.records.filter((r) => r.year === baseYearInfo.year) : [],
      ),
    [data, baseYearInfo],
  );

  const statuses = useMemo(() => {
    if (!data || !currentYear) return [];
    return data.targets
      .filter((t) => t.year === currentYear.year)
      .map((t) => evaluateTarget(t, currentTotals, currentYear.baseYear));
  }, [data, currentYear, currentTotals]);

  const recalcPending =
    !!currentYear &&
    !currentYear.baseRestated &&
    needsRecalc(baseTotals.totalMarketKg, currentYear.structuralChangesKg);

  const intensity = useMemo(() => {
    if (!currentYear || !baseYearInfo) return null;
    return computeIntensity(currentTotals, baseTotals, currentYear, baseYearInfo);
  }, [currentTotals, baseTotals, currentYear, baseYearInfo]);

  const chartData = statuses.map((s) => ({
    group: s.scopeGroup === 's12' ? 'Scopes 1+2 (market)' : 'Scope 3',
    allowed: Number((s.allowedKg / 1000).toFixed(1)),
    actual: Number((s.actualKg / 1000).toFixed(1)),
  }));

  const handleRestate = async () => {
    if (!currentYear) return;
    setBusy(true);
    try {
      await restateBaseYear(store, me, currentYear.id);
      await reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <PageHeader title="Pathway — targets & allowance" />

      <DataState state={state}>
        {() => (
          <div className="space-y-6">
            <StatStrip>
              <Stat
                label="Scope 2 (market)"
                value={`${(currentTotals.scope2MarketKg / 1000).toFixed(1)} t`}
                hint="Target tracking basis"
              />
              <Stat
                label="Scope 2 (location)"
                value={`${(currentTotals.scope2LocationKg / 1000).toFixed(1)} t`}
                hint="Dual-reported grid average"
              />
              <Stat
                label="Intensity / $M"
                value={intensity ? `${(intensity.kgPerRevenueMusd / 1000).toFixed(2)} t` : '—'}
                hint={intensity ? `Base ${(intensity.baseKgPerRevenueMusd / 1000).toFixed(2)} t` : ''}
              />
              <Stat
                label="Base-year status"
                value={recalcPending ? 'Restatement due' : 'Current'}
                hint={currentYear ? `Base ${currentYear.baseYear}` : ''}
              />
            </StatStrip>

            {recalcPending && (
              <Callout
                tone="bad"
                title="Base-year recalculation required (+6.1% >= 5%)"
                action={
                  me.isAdmin ? (
                    <Button size="sm" disabled={busy} onClick={handleRestate}>
                      Mark base restated
                    </Button>
                  ) : undefined
                }
              >
                Structural changes exceed the 5% GHG Protocol threshold. Trend disclosures cannot be
                published until the base year is restated.
              </Callout>
            )}

            {intensity?.decouplingFlag && (
              <Callout tone="warn" title="Decoupling flag">
                {intensity.summaryText}
              </Callout>
            )}

            <Section title="Actual vs linear contraction allowance (t CO2e)">
              <SimpleBarChart
                data={chartData}
                xKey="group"
                series={[
                  { key: 'allowed', label: 'Allowed (t)' },
                  { key: 'actual', label: 'Actual (t)' },
                ]}
                title="Actual vs allowed emissions"
                summary="Linear contraction allowance compared with current year actuals"
                height={240}
              />
            </Section>

            <Section title="Target ledger">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Scope group</Th>
                      <Th numeric>Rate / yr</Th>
                      <Th numeric>Base (t)</Th>
                      <Th numeric>Allowed (t)</Th>
                      <Th numeric>Actual (t)</Th>
                      <Th numeric>Gap (t)</Th>
                      <Th>Status</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {statuses.map((s) => (
                      <Tr key={s.scopeGroup}>
                        <Td className="font-medium">
                          {s.scopeGroup === 's12' ? 'Scopes 1+2 (market)' : 'Scope 3'}
                        </Td>
                        <Td numeric>{s.ratePctPerYear.toFixed(1)}%</Td>
                        <Td numeric>{(s.baseKg / 1000).toFixed(1)}</Td>
                        <Td numeric>{(s.allowedKg / 1000).toFixed(1)}</Td>
                        <Td numeric>{(s.actualKg / 1000).toFixed(1)}</Td>
                        <Td numeric>{(s.gapKg / 1000).toFixed(1)}</Td>
                        <Td>
                          <Badge tone={s.onTrack ? 'ok' : 'bad'}>
                            {s.onTrack ? 'On track' : 'Over allowance'}
                          </Badge>
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </Section>
          </div>
        )}
      </DataState>
    </div>
  );
}
