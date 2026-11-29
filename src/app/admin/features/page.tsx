'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { AlertTriangle, ChevronDown, Loader2, Plus, Store, Trash2 } from 'lucide-react';
import PageHeader from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { featuresApi, type AdminFeature, type AdminFeaturesOverview, type SiteNotice } from '@/lib/api/features';
import { businessesApi } from '@/lib/api/businesses';
import { cn, getApiError } from '@/lib/utils';

const GROUPS: { key: AdminFeature['group']; title: string; hint: string }[] = [
  { key: 'ai', title: 'AI', hint: 'Needs AI switched on with a key on the backend.' },
  { key: 'domains', title: 'Domains', hint: 'Sellers’ own web addresses.' },
  { key: 'commerce', title: 'Shopping', hint: 'What shoppers can do in stores.' },
  { key: 'rules', title: 'Business rules', hint: 'How Shelflyd charges and pays sellers. Changes affect every store.' },
  { key: 'platform', title: 'Platform', hint: '' },
];

/** Switches whose change affects money or who can join: confirm first. */
const CAREFUL = new Set(['SUBSCRIPTION_BILLING', 'SUBSCRIPTION_ENFORCEMENT', 'REQUIRE_PAYOUT_ACCOUNT', 'SELLER_SIGNUPS']);

const when = (iso: string | null) => (iso ? format(new Date(iso), 'd MMM, HH:mm') : '');

/** Shelflyd admin: switch features on or off for everyone, make exceptions for single stores, and set the site notice. */
export default function AdminFeaturesPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin-features'], queryFn: featuresApi.admin });
  const [confirm, setConfirm] = useState<{ feature: AdminFeature; enabled: boolean } | null>(null);

  const onSaved = (next: AdminFeaturesOverview) => {
    qc.setQueryData(['admin-features'], next);
    qc.invalidateQueries({ queryKey: ['features'] });
  };
  const toggle = useMutation({
    mutationFn: ({ feature, enabled }: { feature: AdminFeature; enabled: boolean }) => featuresApi.set(feature.key, enabled),
    onSuccess: (next, { feature, enabled }) => {
      onSaved(next);
      toast.success(`${feature.label} is ${enabled ? 'on' : 'off'} for ${feature.storeLevel ? 'stores without an exception' : 'everyone'}.`);
    },
    onError: (e) => toast.error(getApiError(e, 'Could not change it.')),
  });

  const ask = (feature: AdminFeature, enabled: boolean) => (CAREFUL.has(feature.key) ? setConfirm({ feature, enabled }) : toggle.mutate({ feature, enabled }));

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title="Features" subtitle="Switch features on or off for everyone, or make exceptions for single stores. Changes apply within about 30 seconds." />
      {isLoading || !data ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : (
        <>
          <NoticeCard notice={data.notice} onSaved={onSaved} />
          {GROUPS.map((g) => {
            const items = data.features.filter((f) => f.group === g.key);
            if (!items.length) return null;
            return (
              <section key={g.key} className="space-y-2">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[#64748b]">{g.title}</h2>
                  {g.hint && <p className="text-xs text-[#94a3b8]">{g.hint}</p>}
                </div>
                <div className="divide-y divide-[#f1f5f9] overflow-hidden rounded-2xl bg-white shadow-[0_2px_12px_rgba(9,20,38,0.06)]">
                  {items.map((f) => (
                    <FeatureRow key={f.key} feature={f} busy={toggle.isPending && toggle.variables?.feature.key === f.key} onToggle={(on) => ask(f, on)} onSaved={onSaved} />
                  ))}
                </div>
              </section>
            );
          })}
          <History data={data} />
        </>
      )}

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Switch {confirm?.feature.label.toLowerCase()} {confirm?.enabled ? 'on' : 'off'}?
            </DialogTitle>
            <DialogDescription>{confirm ? consequence(confirm.feature.key, confirm.enabled) : ''}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (confirm) toggle.mutate(confirm);
                setConfirm(null);
              }}
            >
              Yes, switch it {confirm?.enabled ? 'on' : 'off'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function consequence(key: string, on: boolean): string {
  switch (key) {
    case 'SUBSCRIPTION_BILLING':
      return on ? 'Sellers will be charged for their Shelflyd plan when their trial ends.' : 'Shelflyd becomes free: no charges, no card setup and no reminders.';
    case 'SUBSCRIPTION_ENFORCEMENT':
      return on ? 'With billing on, stores whose plan has lapsed will be hidden from shoppers.' : 'No store will be hidden for an unpaid plan.';
    case 'REQUIRE_PAYOUT_ACCOUNT':
      return on
        ? 'Stores without a payout account will stop taking payments until they add one.'
        : 'Stores without a payout account can take payments, and that money lands in Shelflyd’s own Paystack account to pay out by hand.';
    case 'SELLER_SIGNUPS':
      return on ? 'People can open new shops again.' : 'Nobody can open a new shop until you switch this back on. Existing stores aren’t affected.';
    default:
      return '';
  }
}

function FeatureRow({ feature: f, busy, onToggle, onSaved }: { feature: AdminFeature; busy: boolean; onToggle: (on: boolean) => void; onSaved: (o: AdminFeaturesOverview) => void }) {
  const [open, setOpen] = useState(false);
  const blocked = !!f.setupProblem;
  const effective = f.enabled && !blocked;
  return (
    <div className="p-5">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-[#091426]">{f.label}</p>
            <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', effective ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600')}>
              {effective ? 'On' : 'Off'}
            </span>
            {blocked && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                <AlertTriangle className="h-3 w-3" /> Needs setup
              </span>
            )}
            {f.changed && <span className="rounded-full bg-[#eff4ff] px-2 py-0.5 text-[11px] font-medium text-[#0058be]">Changed from default</span>}
          </div>
          <p className="mt-1 text-sm text-[#64748b]">{f.description}</p>
          {blocked && <p className="mt-1 text-xs text-amber-800">{f.setupProblem}</p>}
          {f.changedBy && (
            <p className="mt-1 text-[11px] text-[#94a3b8]">
              Last changed by {f.changedBy} · {when(f.changedAt)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 pt-0.5">
          {busy && <Loader2 className="h-4 w-4 animate-spin text-[#64748b]" />}
          <Switch
            aria-label={`${f.label} for everyone`}
            checked={effective}
            disabled={busy || (blocked && !f.enabled)}
            onCheckedChange={(on) => onToggle(on)}
          />
        </div>
      </div>
      {f.storeLevel && (
        <div className="mt-3">
          <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 text-xs font-semibold text-[#0058be] hover:underline" aria-expanded={open}>
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
            Store exceptions{f.overrides.length ? ` (${f.overrides.length})` : ''}
          </button>
          {open && <Overrides feature={f} onSaved={onSaved} />}
        </div>
      )}
    </div>
  );
}

function Overrides({ feature: f, onSaved }: { feature: AdminFeature; onSaved: (o: AdminFeaturesOverview) => void }) {
  const { data: stores } = useQuery({ queryKey: ['admin-businesses-all'], queryFn: businessesApi.adminListAll, staleTime: 60_000 });
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<{ id: number; name: string } | null>(null);
  const [enabled, setEnabled] = useState(!f.enabled);
  const [note, setNote] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || picked) return [];
    return (stores ?? []).filter((b) => b.name.toLowerCase().includes(q) || b.slug?.toLowerCase().includes(q)).slice(0, 6);
  }, [stores, query, picked]);

  const add = useMutation({
    mutationFn: () => featuresApi.setOverride(f.key, picked!.id, enabled, note.trim()),
    onSuccess: (next) => {
      onSaved(next);
      toast.success(`${f.label} is ${enabled ? 'on' : 'off'} for ${picked?.name}.`);
      setPicked(null);
      setQuery('');
      setNote('');
    },
    onError: (e) => toast.error(getApiError(e, 'Could not save the exception.')),
  });
  const remove = useMutation({
    mutationFn: (businessId: number) => featuresApi.removeOverride(f.key, businessId),
    onSuccess: (next) => onSaved(next),
    onError: (e) => toast.error(getApiError(e, 'Could not remove it.')),
  });

  return (
    <div className="mt-3 space-y-3 rounded-xl bg-[#f8f9ff] p-4">
      <p className="text-xs text-[#64748b]">
        An exception wins over the switch above for that store: turn it on for a few stores to try it out, or off for one store.
      </p>
      {f.overrides.length > 0 && (
        <ul className="space-y-1.5">
          {f.overrides.map((o) => (
            <li key={o.businessId} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 text-sm">
              <Store className="h-4 w-4 shrink-0 text-[#94a3b8]" />
              <span className="min-w-0 flex-1">
                <span className="font-medium text-[#091426]">{o.businessName}</span>
                {o.note && <span className="block truncate text-xs text-[#64748b]">{o.note}</span>}
              </span>
              <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', o.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}>
                {o.enabled ? 'On' : 'Off'} here
              </span>
              <button type="button" onClick={() => remove.mutate(o.businessId)} aria-label={`Remove the exception for ${o.businessName}`} className="rounded p-1 text-[#94a3b8] hover:text-rose-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="space-y-2">
        <div className="relative">
          <Input
            value={picked ? picked.name : query}
            onChange={(e) => {
              setPicked(null);
              setQuery(e.target.value);
            }}
            placeholder="Search for a store by name"
            className="bg-white"
          />
          {matches.length > 0 && (
            <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border bg-white shadow-lg">
              {matches.map((b) => (
                <li key={b.id}>
                  <button type="button" onClick={() => setPicked({ id: b.id, name: b.name })} className="w-full px-3 py-2 text-left text-sm hover:bg-[#f8f9ff]">
                    {b.name} <span className="text-xs text-[#94a3b8]">{b.slug}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border bg-white p-0.5" role="radiogroup" aria-label="On or off for this store">
            {[true, false].map((v) => (
              <button
                key={String(v)}
                type="button"
                role="radio"
                aria-checked={enabled === v}
                onClick={() => setEnabled(v)}
                className={cn('rounded-md px-3 py-1 text-xs font-semibold', enabled === v ? 'bg-[#091426] text-white' : 'text-[#64748b]')}
              >
                {v ? 'On for this store' : 'Off for this store'}
              </button>
            ))}
          </div>
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Why (optional)" className="h-8 min-w-40 flex-1 bg-white text-sm" />
          <Button size="sm" className="gap-1" disabled={!picked || add.isPending} onClick={() => add.mutate()}>
            {add.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Add exception
          </Button>
        </div>
      </div>
    </div>
  );
}

function NoticeCard({ notice, onSaved }: { notice: SiteNotice; onSaved: (o: AdminFeaturesOverview) => void }) {
  const [draft, setDraft] = useState<SiteNotice>(notice);
  const save = useMutation({
    mutationFn: (n: SiteNotice) => featuresApi.setNotice(n),
    onSuccess: (next, n) => {
      onSaved(next);
      setDraft(next.notice);
      toast.success(n.enabled ? 'The notice is showing.' : 'The notice is hidden.');
    },
    onError: (e) => toast.error(getApiError(e, 'Could not save the notice.')),
  });
  return (
    <section className="space-y-3 rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(9,20,38,0.06)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-semibold text-[#091426]">Site notice</p>
          <p className="text-sm text-[#64748b]">A strip across the top of shelflyd.com and every seller’s dashboard, for maintenance or announcements.</p>
        </div>
        <Switch aria-label="Show the site notice" checked={draft.enabled} onCheckedChange={(enabled) => save.mutate({ ...draft, enabled })} disabled={save.isPending} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input value={draft.message} maxLength={240} onChange={(e) => setDraft({ ...draft, message: e.target.value })} placeholder="Scheduled maintenance tonight, 11pm to midnight." />
        <select
          value={draft.tone}
          onChange={(e) => setDraft({ ...draft, tone: e.target.value as SiteNotice['tone'] })}
          className="h-9 rounded-lg border bg-white px-2 text-sm"
          aria-label="Notice colour"
        >
          <option value="info">Blue (information)</option>
          <option value="warning">Amber (warning)</option>
          <option value="success">Green (good news)</option>
        </select>
        <Button variant="outline" onClick={() => save.mutate(draft)} disabled={save.isPending || !draft.message.trim()}>
          Save
        </Button>
      </div>
    </section>
  );
}

function History({ data }: { data: AdminFeaturesOverview }) {
  if (!data.history.length) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[#64748b]">Recent changes</h2>
      <ul className="divide-y divide-[#f1f5f9] overflow-hidden rounded-2xl bg-white text-sm shadow-[0_2px_12px_rgba(9,20,38,0.06)]">
        {data.history.map((c, i) => (
          <li key={i} className="flex flex-wrap items-baseline gap-x-2 px-5 py-2.5">
            <span className="font-medium text-[#091426]">{c.label}</span>
            <span className="text-[#64748b]">
              {c.action === 'default' ? 'back to the platform setting' : c.action === 'on' ? 'switched on' : 'switched off'}
              {c.businessName ? ` for ${c.businessName}` : ''}
            </span>
            <span className="ml-auto text-xs text-[#94a3b8]">
              {c.changedBy} · {when(c.at)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
