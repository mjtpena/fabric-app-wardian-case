import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp, useThemePref } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  FloatingPanel,
  Legend,
  LensBar,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
} from '@x10/shared/ui';

import { METHOD_LABELS } from '../domain/config';
import {
  computeDataQuality,
  computeIntensity,
  computeMonthlyTonnes,
  computeScopeTotals,
  evaluateTarget,
  needsRecalc,
} from '../domain/rules';
import { loadWardianData } from '../domain/store';
import type { Schema } from '../model';
import { WardianSvg, type WardianLens } from '../case/WardianSvg';

const LENSES: Array<{ value: WardianLens; label: string; keyHint: string }> = [
  { value: 'scopes', label: 'Scope 1/2/3', keyHint: '1' },
  { value: 'quality', label: 'Data quality', keyHint: '2' },
  { value: 'scope2', label: 'Scope 2 dual', keyHint: '3' },
  { value: 'pathway', label: 'Target pathway', keyHint: '4' },
  { value: 'disclosures', label: 'Disclosures', keyHint: '5' },
];

export function HomePage() {
  const { store, me } = useApp<Schema>();
  const [themePref] = useThemePref();
  const [sysDark, setSysDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const dark = themePref === 'dark' || (themePref === 'system' && sysDark);

  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<WardianLens>('scopes');
  const [viewAs, setViewAs] = useState<'lead' | 'contributor'>(me.isAdmin ? 'lead' : 'contributor');
  const [selectedScope, setSelectedScope] = useState<1 | 2 | 3 | null>(null);

  const loader = useCallback(() => loadWardianData(store), [store]);
  const state = useAsync(loader, [loader]);
  const { data, reload } = state;
  usePolling(reload, 5000);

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
  const quality = useMemo(() => computeDataQuality(currentRecords), [currentRecords]);
  const monthly = useMemo(() => computeMonthlyTonnes(currentRecords), [currentRecords]);

  const intensity = useMemo(() => {
    if (!currentYear || !baseYearInfo) {
      return {
        kgPerFte: 0,
        kgPerRevenueMusd: 0,
        baseKgPerFte: 0,
        baseKgPerRevenueMusd: 0,
        intensityFalling: false,
        absoluteRising: false,
        decouplingFlag: false,
        summaryText: '',
      };
    }
    return computeIntensity(currentTotals, baseTotals, currentYear, baseYearInfo);
  }, [currentTotals, baseTotals, currentYear, baseYearInfo]);

  const targetStatuses = useMemo(() => {
    if (!data || !currentYear) return [];
    return data.targets
      .filter((t) => t.year === currentYear.year)
      .map((t) => evaluateTarget(t, currentTotals, currentYear.baseYear));
  }, [data, currentYear, currentTotals]);

  const recalcPending = useMemo(() => {
    if (!currentYear || currentYear.baseRestated) return false;
    return needsRecalc(baseTotals.totalMarketKg, currentYear.structuralChangesKg);
  }, [currentYear, baseTotals.totalMarketKg]);

  const disclosures = data?.disclosures ?? [];
  const reviewedCount = disclosures.filter((d) => d.status !== 'draft').length;

  useHotkeys({
    '1': () => setLens('scopes'),
    '2': () => setLens('quality'),
    '3': () => setLens('scope2'),
    '4': () => setLens('pathway'),
    '5': () => setLens('disclosures'),
    v: () => setViewAs((p) => (p === 'lead' ? 'contributor' : 'lead')),
    Escape: () => setSelectedScope(null),
  });

  const todayItems = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      detail: string;
      severity: 'bad' | 'warn' | 'info' | 'ok';
      scope: 1 | 2 | 3;
    }> = [];

    if (recalcPending) {
      items.push({
        id: 'recalc',
        title: 'Base-year restatement required',
        detail: 'Structural change (+6.1%) >= 5% threshold; trend publication is blocked.',
        severity: 'bad',
        scope: 1,
      });
    }
    if (intensity.decouplingFlag) {
      items.push({
        id: 'decoupling',
        title: 'Decoupling flag: intensity down, absolute up',
        detail: intensity.summaryText,
        severity: 'warn',
        scope: 1,
      });
    }
    if (quality.gaps.length > 0) {
      items.push({
        id: 'gaps',
        title: `${quality.gaps.length} category reporting gaps`,
        detail: quality.gaps.map((g) => g.category).join(', '),
        severity: 'warn',
        scope: 3,
      });
    }
    if (quality.unverifiedCount > 0) {
      items.push({
        id: 'spend',
        title: `${Math.round(quality.spendOrEstimatedShare * 100)}% spend-based / estimated`,
        detail: `${quality.unverifiedCount} records at Tier 4–5 clouding the upper canopy.`,
        severity: 'info',
        scope: 3,
      });
    }
    if (reviewedCount < disclosures.length) {
      items.push({
        id: 'disc',
        title: `${disclosures.length - reviewedCount} draft disclosures pending`,
        detail: `${reviewedCount} of ${disclosures.length} sections reviewed.`,
        severity: 'info',
        scope: 2,
      });
    }
    return items.slice(0, 5);
  }, [recalcPending, intensity, quality, reviewedCount, disclosures.length]);

  const legendItems = [
    { color: dark ? '#2b5870' : '#3a728f', label: 'Scope 1 (direct)' },
    { color: dark ? '#3896a6' : '#52adbd', label: 'Scope 2 (market / location)' },
    { color: dark ? '#5a8eb3' : '#7eb0d4', label: 'Scope 3 (value chain)' },
  ];

  return (
    <DataState state={state}>
      {() => (
        <StagePage
          label="Glass Wardian case"
          view={view}
          title="The Wardian Case"
          meta={
            currentYear
              ? `${currentYear.year} · ${(currentTotals.totalMarketKg / 1000).toFixed(1)} t CO2e (market) · ${(currentTotals.totalLocationKg / 1000).toFixed(1)} t (location)`
              : ''
          }
          breadcrumb={[
            { label: 'Case', onClick: () => setSelectedScope(null) },
            ...(selectedScope ? [{ label: `Scope ${selectedScope}` }] : []),
          ]}
          topRight={
            <ViewToggle
              value={view}
              onChange={setView}
              stageLabel="Case"
              glass={view === 'stage'}
            />
          }
          lenses={
            <LensBar
              lenses={LENSES}
              value={lens}
              onChange={(v) => setLens(v as WardianLens)}
            />
          }
          legend={<Legend title="Atmosphere" items={legendItems} collapsible />}
          bottomRight={
            <ViewAsSwitch
              options={[
                { value: 'lead', label: 'Sustainability lead' },
                { value: 'contributor', label: 'Contributor' },
              ]}
              value={viewAs}
              onChange={(v) => setViewAs(v as 'lead' | 'contributor')}
            />
          }
          side={
            <TodayPanel
              bare
              items={todayItems.map((it) => ({
                id: it.id,
                title: it.title,
                detail: it.detail,
                severity: it.severity,
              }))}
              onSelect={(item) => {
                const found = todayItems.find((i) => i.id === item.id);
                if (found) setSelectedScope(found.scope);
              }}
            />
          }
          sideCount={todayItems.length}
          stage={
            <div className={`relative h-full w-full ${dark ? 'bg-[#0d151d]' : 'bg-[#e6f0f5]'}`}>
              <div className="h-full w-[calc(100%-var(--side-w,0px))]">
                {currentYear && baseYearInfo && (
                  <WardianSvg
                    currentYear={currentYear.year}
                    baseYear={baseYearInfo.year}
                    currentTotals={currentTotals}
                    baseTotals={baseTotals}
                    quality={quality}
                    intensity={intensity}
                    targets={targetStatuses}
                    recalcPending={recalcPending}
                    disclosureReviewedCount={reviewedCount}
                    disclosureTotalCount={disclosures.length}
                    lens={lens}
                    selectedScope={selectedScope}
                    onSelectScope={setSelectedScope}
                    dark={dark}
                  />
                )}
              </div>

              {selectedScope && (
                <FloatingPanel
                  className="absolute bottom-24 right-4 z-20 w-80 max-w-[calc(100vw-2rem)] p-4 md:right-[calc(var(--side-w,0px)+1rem)]"
                  data-testid="scope-inspector"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-semibold text-fg">Scope {selectedScope}</div>
                      <div className="text-xs text-muted">
                        {selectedScope === 1
                          ? 'Direct fuel & heating'
                          : selectedScope === 2
                            ? 'Dual-reported electricity'
                            : 'Value-chain categories'}
                      </div>
                    </div>
                    <Badge tone="brand">
                      {selectedScope === 1
                        ? `${(currentTotals.scope1Kg / 1000).toFixed(1)} t`
                        : selectedScope === 2
                          ? `${(currentTotals.scope2MarketKg / 1000).toFixed(1)} t mkt`
                          : `${(currentTotals.scope3Kg / 1000).toFixed(1)} t`}
                    </Badge>
                  </div>
                  {selectedScope === 2 && (
                    <div className="mt-2 text-xs text-muted">
                      Location-based: {(currentTotals.scope2LocationKg / 1000).toFixed(1)} t ·
                      Market-based: {(currentTotals.scope2MarketKg / 1000).toFixed(1)} t (target basis)
                    </div>
                  )}
                  <div className="mt-3 flex gap-2">
                    <Link to="/drill">
                      <Button size="sm">Open drill log</Button>
                    </Link>
                    <Button size="sm" variant="ghost" onClick={() => setSelectedScope(null)}>
                      Close
                    </Button>
                  </div>
                </FloatingPanel>
              )}
            </div>
          }
          list={
            <div className="space-y-6 p-4 md:p-6">
              <div>
                <h2 className="text-base font-semibold text-fg">
                  Monthly tonnes CO2e ({currentYear?.year})
                </h2>
                <TableWrap className="mt-2">
                  <Table data-testid="monthly-tonnes-table">
                    <thead>
                      <Tr>
                        <Th>Month</Th>
                        <Th numeric>Scope 1 (t)</Th>
                        <Th numeric>Scope 2 market (t)</Th>
                        <Th numeric>Scope 2 location (t)</Th>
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
                          <Td numeric>{m.scope2LocationT.toFixed(2)}</Td>
                          <Td numeric>{m.scope3T.toFixed(2)}</Td>
                          <Td numeric className="font-semibold" data-testid={`month-total-${m.label}`}>
                            {m.totalMarketT.toFixed(2)}
                          </Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </div>

              <div>
                <h2 className="text-base font-semibold text-fg">
                  GHG inventory records ({currentRecords.length})
                </h2>
                <TableWrap className="mt-2">
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Month</Th>
                        <Th>Scope</Th>
                        <Th>Category</Th>
                        <Th>Method</Th>
                        <Th numeric>Tonnes CO2e</Th>
                        <Th numeric>Tier</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {currentRecords.slice(0, 40).map((r) => (
                        <Tr key={r.id}>
                          <Td className="font-mono text-xs">{r.month.slice(0, 7)}</Td>
                          <Td>Scope {r.scope}</Td>
                          <Td className="font-medium">{r.category}</Td>
                          <Td>{METHOD_LABELS[r.method]}</Td>
                          <Td numeric>{((r.activityAmount * r.factorKgPerUnit) / 1000).toFixed(2)}</Td>
                          <Td numeric>Q{r.dataQuality}</Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </div>
            </div>
          }
        />
      )}
    </DataState>
  );
}
