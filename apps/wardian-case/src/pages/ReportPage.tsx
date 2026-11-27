import { useCallback, useMemo } from 'react';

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
  computeMonthlyTonnes,
  computeScopeTotals,
} from '../domain/rules';
import { loadWardianData } from '../domain/store';
import type { Schema } from '../model';

export function ReportPage() {
  const { store } = useApp<Schema>();
  const loader = useCallback(() => loadWardianData(store), [store]);
  const state = useAsync(loader, [loader]);
  const { data } = state;

  const currentYear = data?.years[0] ?? null;
  const baseYearInfo = useMemo(
    () => data?.years.find((y) => y.year === currentYear?.baseYear) ?? data?.years[1] ?? currentYear,
    [data, currentYear],
  );
  const currentRecords = useMemo(
    () => (data && currentYear ? data.records.filter((r) => r.year === currentYear.year) : []),
    [data, currentYear],
  );
  const baseRecords = useMemo(
    () => (data && baseYearInfo ? data.records.filter((r) => r.year === baseYearInfo.year) : []),
    [data, baseYearInfo],
  );

  const currentTotals = useMemo(() => computeScopeTotals(currentRecords), [currentRecords]);
  const baseTotals = useMemo(() => computeScopeTotals(baseRecords), [baseRecords]);
  const monthly = useMemo(() => computeMonthlyTonnes(currentRecords), [currentRecords]);
  const intensity = useMemo(() => {
    if (!currentYear || !baseYearInfo) return null;
    return computeIntensity(currentTotals, baseTotals, currentYear, baseYearInfo);
  }, [currentTotals, baseTotals, currentYear, baseYearInfo]);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <PageHeader
        title="Core annual report"
        actions={
          <Button variant="secondary" onClick={() => window.print()}>
            Print report
          </Button>
        }
      />

      <DataState state={state}>
        {(d) => (
          <div className="space-y-6">
            <StatStrip>
              <Stat label="Scope 1" value={`${(currentTotals.scope1Kg / 1000).toFixed(1)} t`} />
              <Stat
                label="Scope 2 (market)"
                value={`${(currentTotals.scope2MarketKg / 1000).toFixed(1)} t`}
                hint={`Location: ${(currentTotals.scope2LocationKg / 1000).toFixed(1)} t`}
              />
              <Stat label="Scope 3" value={`${(currentTotals.scope3Kg / 1000).toFixed(1)} t`} />
              <Stat
                label="Total (market)"
                value={`${(currentTotals.totalMarketKg / 1000).toFixed(1)} t`}
              />
            </StatStrip>

            {intensity?.decouplingFlag && (
              <Callout tone="warn" title="Intensity vs absolute">
                {intensity.summaryText}
              </Callout>
            )}

            <Section title={`Monthly emissions summary (${currentYear?.year})`}>
              <TableWrap>
                <Table data-testid="report-monthly-table">
                  <thead>
                    <Tr>
                      <Th>Month</Th>
                      <Th numeric>Scope 1 (t)</Th>
                      <Th numeric>Scope 2 mkt (t)</Th>
                      <Th numeric>Scope 3 (t)</Th>
                      <Th numeric>Total market (t)</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {monthly.map((m) => (
                      <Tr key={m.monthIndex}>
                        <Td className="font-medium">{m.label}</Td>
                        <Td numeric>{m.scope1T.toFixed(2)}</Td>
                        <Td numeric>{m.scope2MarketT.toFixed(2)}</Td>
                        <Td numeric>{m.scope3T.toFixed(2)}</Td>
                        <Td numeric className="font-semibold" data-testid={`report-month-${m.label}`}>
                          {m.totalMarketT.toFixed(2)}
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </Section>

            <Section title="Disclosures">
              <div className="space-y-4">
                {d.disclosures.map((disc) => (
                  <div key={disc.id} className="rounded-xl border border-line bg-surface p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-fg">{disc.section}</h3>
                      <Badge tone={disc.status === 'published' ? 'ok' : 'neutral'}>
                        {disc.status}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{disc.body}</p>
                  </div>
                ))}
              </div>
            </Section>
          </div>
        )}
      </DataState>
    </div>
  );
}
