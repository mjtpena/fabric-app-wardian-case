import { useCallback, useMemo } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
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

import { computeDataQuality, computeScopeTotals } from '../domain/rules';
import { loadWardianData } from '../domain/store';
import type { Schema } from '../model';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function AssayPage() {
  const { store } = useApp<Schema>();
  const loader = useCallback(() => loadWardianData(store), [store]);
  const state = useAsync(loader, [loader]);
  const { data } = state;

  const currentYear = data?.years[0]?.year;
  const currentRecords = useMemo(
    () => (data && currentYear ? data.records.filter((r) => r.year === currentYear) : []),
    [data, currentYear],
  );
  const quality = useMemo(() => computeDataQuality(currentRecords), [currentRecords]);
  const totals = useMemo(() => computeScopeTotals(currentRecords), [currentRecords]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <PageHeader title="Assay — data quality & gaps" />

      <DataState state={state}>
        {() => (
          <div className="space-y-6">
            <StatStrip>
              <Stat
                label="Weighted quality tier"
                value={quality.weightedMeanQuality.toFixed(2)}
                hint="1 = metered, 5 = proxy"
              />
              <Stat
                label="Spend / estimated share"
                value={`${Math.round(quality.spendOrEstimatedShare * 100)}%`}
                hint="Share of kg CO2e"
              />
              <Stat
                label="Category gaps"
                value={String(quality.gaps.length)}
                hint=">= 6 months reported, missing months"
              />
              <Stat
                label="Scope 2 dual gap"
                value={`${((totals.scope2LocationKg - totals.scope2MarketKg) / 1000).toFixed(1)} t`}
                hint="Location minus market"
              />
            </StatStrip>

            <Section title="Detected monthly reporting gaps">
              {quality.gaps.length === 0 ? (
                <Callout tone="ok" title="No monthly gaps detected" />
              ) : (
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Scope</Th>
                        <Th>Category</Th>
                        <Th numeric>Months reported</Th>
                        <Th>Missing months</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {quality.gaps.map((g) => (
                        <Tr key={`${g.scope}-${g.category}`}>
                          <Td>Scope {g.scope}</Td>
                          <Td className="font-medium">{g.category}</Td>
                          <Td numeric>{g.reportedMonths.length} / 12</Td>
                          <Td>
                            <Badge tone="warn">
                              {g.missingMonths.map((m) => MONTH_LABELS[m - 1]).join(', ')}
                            </Badge>
                          </Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              )}
            </Section>
          </div>
        )}
      </DataState>
    </div>
  );
}
