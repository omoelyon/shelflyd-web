'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { customOrdersApi, measurementsApi, type MeasureTemplate } from '@/lib/api/custom-orders';
import { Card, Field, inputCls, primaryBtn, secondaryBtn } from '@/components/features/custom-orders/ui';
import { cn, getApiError } from '@/lib/utils';

/** The store's stages (what customers see on their tracking page), its usual deposit, weekly limit and rush terms, and its measurement forms. */
export default function CustomOrderSettingsPage() {
  return (
    <div className="max-w-2xl space-y-5">
      <StagesCard />
      <CapacityCard />
      <FormsCard />
    </div>
  );
}

const move = <T,>(list: T[], i: number, by: number) => {
  const j = i + by;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

function StagesCard() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['custom-order-settings'], queryFn: customOrdersApi.settings });
  const [stages, setStages] = useState<string[]>([]);
  const [pct, setPct] = useState('50');
  const [loadedFrom, setLoadedFrom] = useState<typeof data>();
  if (data && data !== loadedFrom) { setLoadedFrom(data); setStages(data.stages); setPct(String(data.depositPercent)); }
  const save = useMutation({
    mutationFn: () => customOrdersApi.saveSettings({ stages: stages.map((s) => s.trim()).filter(Boolean), depositPercent: Math.min(100, Math.max(0, Number(pct) || 0)) }),
    onSuccess: (s) => { qc.setQueryData(['custom-order-settings'], s); toast.success('Stages saved. New orders use them.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t save the stages.')),
  });
  if (!data) return <Skeleton className="h-64 rounded-2xl" />;
  return (
    <Card title="Stages">
      <p className="text-sm text-(--d-muted)">The steps an order moves through. Customers see them on their tracking page. Changes apply to new orders.</p>
      <ol className="space-y-2">
        {stages.map((s, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="w-6 text-right text-sm font-semibold text-(--d-muted)">{i + 1}</span>
            <input aria-label={`Stage ${i + 1}`} value={s} maxLength={40} onChange={(e) => setStages((l) => l.map((x, j) => (j === i ? e.target.value : x)))} className={inputCls} />
            <button type="button" aria-label="Move up" onClick={() => setStages((l) => move(l, i, -1))} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl hover:bg-(--d-surface-2)"><ArrowUp className="h-4 w-4" /></button>
            <button type="button" aria-label="Move down" onClick={() => setStages((l) => move(l, i, 1))} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl hover:bg-(--d-surface-2)"><ArrowDown className="h-4 w-4" /></button>
            <button type="button" aria-label={`Remove ${s || 'stage'}`} disabled={stages.length <= 2} onClick={() => setStages((l) => l.filter((_, j) => j !== i))}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-(--d-muted) hover:bg-(--d-surface-2) disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ol>
      {stages.length < 12 && <button type="button" className={secondaryBtn} onClick={() => setStages((l) => [...l.slice(0, -1), '', ...l.slice(-1)])}><Plus className="h-4 w-4" aria-hidden="true" /> Add a stage</button>}
      <p className="text-xs text-(--d-muted)">The last stage finishes the order. A stage with “Ready” in its name tells the customer it&apos;s ready.</p>
      <Field label="Usual deposit (% of the total)" hint="Suggested on each new order; you can change it per order." className="max-w-xs">
        <input value={pct} onChange={(e) => setPct(e.target.value.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" className={inputCls} />
      </Field>
      <button type="button" className={primaryBtn} disabled={save.isPending || stages.filter((s) => s.trim()).length < 2} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save stages'}</button>
    </Card>
  );
}

/** How many outfits a week, and whether customers can pay to have one sooner. */
function CapacityCard() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['custom-order-settings'], queryFn: customOrdersApi.settings });
  const [cap, setCap] = useState('');
  const [rush, setRush] = useState('');
  const [rushDays, setRushDays] = useState('3');
  const [loadedFrom, setLoadedFrom] = useState<typeof data>();
  if (data && data !== loadedFrom) {
    setLoadedFrom(data);
    setCap(data.weeklyCapacity ? String(data.weeklyCapacity) : '');
    setRush(data.rushPercent ? String(data.rushPercent) : '');
    setRushDays(String(data.rushMinDays ?? 3));
  }
  const save = useMutation({
    mutationFn: () => customOrdersApi.saveSettings({
      stages: data!.stages,
      depositPercent: data!.depositPercent,
      weeklyCapacity: Number(cap) || 0,
      rushPercent: Math.min(200, Number(rush) || 0),
      rushMinDays: Math.min(60, Math.max(1, Number(rushDays) || 3)),
    }),
    onSuccess: (s) => { qc.setQueryData(['custom-order-settings'], s); qc.invalidateQueries({ queryKey: ['custom-capacity'] }); qc.invalidateQueries({ queryKey: ['custom-styles'] }); toast.success('Saved. Ready dates on your store use it now.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t save it.')),
  });
  if (!data) return <Skeleton className="h-48 rounded-2xl" />;
  return (
    <Card title="Weekly limit and rush orders">
      <p className="text-sm text-(--d-muted)">For styles customers order from your store. When a week is full, new orders get the next week&apos;s date.</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Outfits a week" hint="Leave empty for no limit">
          <input value={cap} onChange={(e) => setCap(e.target.value.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" className={inputCls} placeholder="No limit" />
        </Field>
        <Field label="Rush fee (%)" hint="Leave empty for no rush orders">
          <input value={rush} onChange={(e) => setRush(e.target.value.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" className={inputCls} placeholder="30" />
        </Field>
        <Field label="Fewest days for a rush">
          <input value={rushDays} onChange={(e) => setRushDays(e.target.value.replace(/\D/g, '').slice(0, 2))} inputMode="numeric" className={inputCls} />
        </Field>
      </div>
      {Number(rush) > 0 && <p className="text-sm text-(--d-muted)">A customer who needs a ₦60,000 outfit sooner than your earliest date pays ₦{Math.round(60000 * Number(rush) / 100).toLocaleString('en-NG')} more, as long as it&apos;s at least {Math.max(1, Number(rushDays) || 3)} days away.</p>}
      <button type="button" className={primaryBtn} disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save'}</button>
    </Card>
  );
}

function FormsCard() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['measure-templates'], queryFn: measurementsApi.templates });
  const [forms, setForms] = useState<MeasureTemplate[]>([]);
  const [newField, setNewField] = useState<Record<number, string>>({});
  const [loadedFrom, setLoadedFrom] = useState<typeof data>();
  if (data && data !== loadedFrom) { setLoadedFrom(data); setForms(data); }
  const save = useMutation({
    mutationFn: () => measurementsApi.saveTemplates(forms.map((f) => ({ name: f.name.trim(), fields: f.fields }))),
    onSuccess: (t) => { qc.setQueryData(['measure-templates'], t); toast.success('Measurement forms saved.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t save the forms.')),
  });
  const set = (i: number, patch: Partial<MeasureTemplate>) => setForms((l) => l.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const addField = (i: number) => {
    const v = (newField[i] ?? '').trim();
    if (!v) return;
    if (!forms[i].fields.some((f) => f.toLowerCase() === v.toLowerCase())) set(i, { fields: [...forms[i].fields, v] });
    setNewField((m) => ({ ...m, [i]: '' }));
  };
  if (!data) return <Skeleton className="h-64 rounded-2xl" />;
  return (
    <Card title="Measurement forms">
      <p className="text-sm text-(--d-muted)">The forms you fill in when measuring. Rename them, add your own measurements, or add a form.</p>
      <div className="space-y-3">
        {forms.map((f, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-(--d-line) p-3">
            <div className="flex items-center gap-2">
              <input aria-label="Form name" value={f.name} maxLength={60} onChange={(e) => set(i, { name: e.target.value })} className={cn(inputCls, 'font-semibold')} />
              <button type="button" aria-label="Move up" onClick={() => setForms((l) => move(l, i, -1))} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl hover:bg-(--d-surface-2)"><ArrowUp className="h-4 w-4" /></button>
              <button type="button" aria-label={`Remove ${f.name || 'form'}`} disabled={forms.length <= 1} onClick={() => setForms((l) => l.filter((_, j) => j !== i))}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-(--d-muted) hover:bg-(--d-surface-2) disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {f.fields.map((field) => (
                <span key={field} className="inline-flex items-center gap-1 rounded-full bg-(--d-muted-bg) py-1 pl-3 pr-1 text-sm">
                  {field}
                  <button type="button" aria-label={`Remove ${field}`} onClick={() => set(i, { fields: f.fields.filter((x) => x !== field) })} className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-(--d-surface)"><X className="h-3 w-3" /></button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input aria-label={`Add a measurement to ${f.name}`} value={newField[i] ?? ''} maxLength={40} placeholder="Add a measurement, e.g. Side slit"
                onChange={(e) => setNewField((m) => ({ ...m, [i]: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addField(i); } }} className={inputCls} />
              <button type="button" className={secondaryBtn} onClick={() => addField(i)}>Add</button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondaryBtn} onClick={() => setForms((l) => [...l, { name: 'New form', fields: [] }])}><Plus className="h-4 w-4" aria-hidden="true" /> Add a form</button>
        <button type="button" className={primaryBtn} disabled={save.isPending || forms.some((f) => !f.name.trim() || f.fields.length === 0)} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save forms'}</button>
      </div>
      {forms.some((f) => f.fields.length === 0) && <p className="text-xs text-(--d-muted)">Each form needs at least one measurement.</p>}
    </Card>
  );
}
