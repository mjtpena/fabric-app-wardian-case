import { useCallback, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Callout,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  TextArea,
  Th,
  Tr,
} from '@x10/shared/ui';

import { METHOD_LABELS } from '../domain/config';
import { parseEmissionCsv } from '../domain/rules';
import { addEmissionRecord, deleteEmissionRecord, loadWardianData } from '../domain/store';
import type { EmissionMethod, Schema } from '../model';

export function DrillLogPage() {
  const { store, me } = useApp<Schema>();
  const loader = useCallback(() => loadWardianData(store), [store]);
  const state = useAsync(loader, [loader]);
  const { data, reload } = state;

  const currentYear = data?.years[0]?.year ?? new Date().getUTCFullYear();
  const [month, setMonth] = useState(`${currentYear}-11`);
  const [scope, setScope] = useState('1');
  const [category, setCategory] = useState('Office heating gas');
  const [method, setMethod] = useState<EmissionMethod>('activity');
  const [amount, setAmount] = useState('1200');
  const [unit, setUnit] = useState('kWh');
  const [factor, setFactor] = useState('0.184');
  const [quality, setQuality] = useState('1');
  const [err, setErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [csvText, setCsvText] = useState('');
  const [csvErrors, setCsvErrors] = useState<Array<{ line: number; message: string }>>([]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setNotice(null);
    try {
      await addEmissionRecord(store, me, {
        year: Number(month.slice(0, 4)) || currentYear,
        month: `${month}-01T00:00:00Z`,
        scope: Number(scope),
        category,
        method,
        activityAmount: Number(amount),
        activityUnit: unit,
        factorKgPerUnit: Number(factor),
        dataQuality: Number(quality),
      });
      setNotice('Emission record logged.');
      await reload();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not add record.');
    }
  };

  const handleCsvImport = async () => {
    setErr(null);
    setNotice(null);
    const parsed = parseEmissionCsv(csvText);
    setCsvErrors(parsed.errors);
    if (parsed.rows.length === 0) return;
    for (const row of parsed.rows) {
      await addEmissionRecord(store, me, {
        year: Number(row.month.slice(0, 4)) || currentYear,
        ...row,
      });
    }
    setNotice(`Imported ${parsed.rows.length} rows (${parsed.errors.length} errors).`);
    setCsvText('');
    await reload();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <PageHeader title="Drill log" />

      <DataState state={state}>
        {(d) => (
          <div className="space-y-6">
            <Section title="Enter emission record">
              <form onSubmit={handleAdd} className="grid gap-4 md:grid-cols-4">
                <Field label="Month (YYYY-MM)" htmlFor="rec-month">
                  <Input id="rec-month" value={month} onChange={(e) => setMonth(e.target.value)} />
                </Field>
                <Field label="Scope" htmlFor="rec-scope">
                  <Select id="rec-scope" value={scope} onChange={(e) => setScope(e.target.value)}>
                    <option value="1">Scope 1</option>
                    <option value="2">Scope 2</option>
                    <option value="3">Scope 3</option>
                  </Select>
                </Field>
                <Field label="Category" htmlFor="rec-cat">
                  <Input id="rec-cat" value={category} onChange={(e) => setCategory(e.target.value)} />
                </Field>
                <Field label="Method" htmlFor="rec-method">
                  <Select
                    id="rec-method"
                    value={method}
                    onChange={(e) => setMethod(e.target.value as EmissionMethod)}
                  >
                    <option value="activity">Activity-based</option>
                    <option value="location">Location-based</option>
                    <option value="market">Market-based</option>
                    <option value="spend">Spend-based</option>
                  </Select>
                </Field>
                <Field label="Activity amount" htmlFor="rec-amt">
                  <Input id="rec-amt" type="number" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
                </Field>
                <Field label="Unit" htmlFor="rec-unit">
                  <Input id="rec-unit" value={unit} onChange={(e) => setUnit(e.target.value)} />
                </Field>
                <Field label="Factor (kg/unit)" htmlFor="rec-fac">
                  <Input id="rec-fac" type="number" step="any" value={factor} onChange={(e) => setFactor(e.target.value)} />
                </Field>
                <Field label="Data quality (1–5)" htmlFor="rec-q">
                  <Select id="rec-q" value={quality} onChange={(e) => setQuality(e.target.value)}>
                    <option value="1">1 — Metered</option>
                    <option value="2">2 — Supplier</option>
                    <option value="3">3 — Average</option>
                    <option value="4">4 — Spend</option>
                    <option value="5">5 — Proxy</option>
                  </Select>
                </Field>
                <div className="md:col-span-4 flex items-center justify-end gap-3">
                  <Button type="submit">Log record</Button>
                </div>
              </form>
              {err && <InlineError error={err} className="mt-3" />}
              {notice && <Callout tone="ok" title={notice} className="mt-3" />}
            </Section>

            <Section title="CSV import (month,scope,category,method,amount,unit,factor,quality)">
              <TextArea
                rows={3}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="2026-11,3,Business travel,spend,18500,USD,0.52,4"
              />
              <div className="mt-2 flex justify-end">
                <Button variant="secondary" onClick={handleCsvImport}>
                  Import CSV
                </Button>
              </div>
              {csvErrors.length > 0 && (
                <Callout tone="warn" title={`${csvErrors.length} CSV row error(s)`} className="mt-3">
                  {csvErrors.map((e) => `Line ${e.line}: ${e.message}`).join(' · ')}
                </Callout>
              )}
            </Section>

            <Section title={`Recent records (${d.records.length})`}>
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Month</Th>
                      <Th>Scope</Th>
                      <Th>Category</Th>
                      <Th>Method</Th>
                      <Th numeric>kg CO2e</Th>
                      <Th numeric>Tier</Th>
                      <Th />
                    </Tr>
                  </thead>
                  <tbody>
                    {d.records.slice(0, 30).map((r) => (
                      <Tr key={r.id}>
                        <Td className="font-mono text-xs">{r.month.slice(0, 7)}</Td>
                        <Td>S{r.scope}</Td>
                        <Td className="font-medium">{r.category}</Td>
                        <Td>{METHOD_LABELS[r.method]}</Td>
                        <Td numeric>{(r.activityAmount * r.factorKgPerUnit).toFixed(1)}</Td>
                        <Td numeric>
                          <Badge tone={r.dataQuality >= 4 ? 'warn' : 'ok'}>Q{r.dataQuality}</Badge>
                        </Td>
                        <Td numeric>
                          {me.isAdmin && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={async () => {
                                await deleteEmissionRecord(store, me, r.id);
                                await reload();
                              }}
                            >
                              Delete
                            </Button>
                          )}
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
