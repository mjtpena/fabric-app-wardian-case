import { useCallback, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Callout,
  DataState,
  InlineError,
  PageHeader,
  Section,
  TextArea,
} from '@x10/shared/ui';

import { loadWardianData, saveDisclosure } from '../domain/store';
import type { Disclosure, Schema } from '../model';

export function DisclosuresPage() {
  const { store, me } = useApp<Schema>();
  const loader = useCallback(() => loadWardianData(store), [store]);
  const state = useAsync(loader, [loader]);
  const { reload } = state;

  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleSave = async (d: Disclosure, status?: 'draft' | 'reviewed' | 'published') => {
    setBusyId(d.id);
    setErr(null);
    setNotice(null);
    try {
      await saveDisclosure(store, me, d.id, {
        body: drafts[d.id] ?? d.body,
        status: status ?? d.status,
      });
      setNotice(`Updated "${d.section}".`);
      await reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Update failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <PageHeader title="Disclosure desk" />

      {err && <InlineError error={err} />}
      {notice && <Callout tone="ok" title={notice} />}

      <DataState state={state}>
        {(data) => (
          <div className="space-y-4">
            {data.disclosures.map((d) => (
              <Section
                key={d.id}
                title={d.section}
                actions={
                  <Badge
                    tone={
                      d.status === 'published'
                        ? 'ok'
                        : d.status === 'reviewed'
                          ? 'info'
                          : 'warn'
                    }
                  >
                    {d.status}
                  </Badge>
                }
              >
                <TextArea
                  rows={3}
                  value={drafts[d.id] ?? d.body}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))}
                  disabled={!me.isAdmin && d.editorSub !== me.sub}
                />
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  {(me.isAdmin || d.editorSub === me.sub) && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busyId === d.id}
                      onClick={() => handleSave(d)}
                    >
                      Save draft
                    </Button>
                  )}
                  {me.isAdmin && d.status === 'draft' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busyId === d.id}
                      onClick={() => handleSave(d, 'reviewed')}
                    >
                      Mark reviewed
                    </Button>
                  )}
                  {me.isAdmin && d.status !== 'published' && (
                    <Button
                      size="sm"
                      disabled={busyId === d.id}
                      onClick={() => handleSave(d, 'published')}
                    >
                      Publish
                    </Button>
                  )}
                </div>
              </Section>
            ))}
          </div>
        )}
      </DataState>
    </div>
  );
}
