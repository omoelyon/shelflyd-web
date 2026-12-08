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
  { key: 'payments', title: 'Payments', hint: 'How shoppers pay stores and how sellers pay Shelflyd. A gateway only works once its keys are set on the backend.' },
  { key: 'commerce', title: 'Shopping', hint: 'What shoppers can do in stores.' },
  { key: 'rules', title: 'Business rules', hint: 'How Shelflyd charges and pays sellers. Changes affect every store.' },
  { key: 'platform', title: 'Platform', hint: '' },
];

/** Switches whose change affects money or who can join: confirm first. */
const CAREFUL = new Set(['SUBSCRIPTION_BILLING', 'SUBSCRIPTION_ENFORCEMENT', 'REQUIRE_PAYOUT_ACCOUNT', 'SELLER_SIGNUPS',
  'ONLINE_PAYMENTS', 'PAYSTACK', 'FLUTTERWAVE', 'STRIPE', 'BANK_TRANSFER', 'PLATFORM_TRANSFER', 'REQUIRE_SELLER_VERIFICATION',
  'IDENTITY_CHECKS', 'REQUIRE_SELLER_ID']);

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
                  <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-(--d-muted)">{g.title}</h2>
                  {g.hint && <p className="text-xs text-(--d-faint)">{g.hint}</p>}
                </div>
                {g.key === 'payments' && <PaymentsLive items={items} />}
                <div className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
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

/** One line on what shoppers and sellers can actually use right now (switched on and set up). */
function PaymentsLive({ items }: { items: AdminFeature[] }) {
  const live = (k: string) => items.some((f) => f.key === k && f.enabled && !f.setupProblem);
  const online = live('ONLINE_PAYMENTS') && live('PAYSTACK');
  const shopper = [
    online && 'Paystack',
    online && live('FLUTTERWAVE') && 'Flutterwave (buyers elsewhere in Africa)',
    online && live('STRIPE') && 'Stripe (buyers outside Africa)',
    live('BANK_TRANSFER') && 'bank transfer to the seller',
  ].filter(Boolean) as string[];
  const seller = live('PLATFORM_TRANSFER') || !online ? 'bank transfer to the company account' : 'Paystack';
  return (
    <div className="rounded-xl border border-(--d-line) bg-(--d-surface) px-4 py-3 text-sm">
      <p className="text-(--d-ink)">
        <span className="font-semibold">Shoppers can pay by:</span>{' '}
        {shopper.length ? shopper.join(', ') : <span className="text-red-700">nothing. Stores can’t take orders.</span>}
      </p>
      <p className="mt-0.5 text-(--d-ink)">
        <span className="font-semibold">Sellers pay Shelflyd by:</span> {seller}
      </p>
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
    case 'ONLINE_PAYMENTS':
      return on
        ? 'Checkout offers online payment through Paystack (and courier delivery, where set up). Make sure Paystack has approved the account.'
        : 'Checkout stops offering online payment. Shoppers pay sellers by bank transfer, and courier delivery is hidden.';
    case 'PAYSTACK':
      return on ? 'Paystack is used for online payments (when Online payments is on).' : 'Online payments stop working: Paystack is how stores take them.';
    case 'FLUTTERWAVE':
      return on ? 'Shoppers elsewhere in Africa are sent to Flutterwave. Their payments land in Shelflyd’s account (not split to sellers).' : 'Those shoppers use Paystack instead.';
    case 'STRIPE':
      return on ? 'Shoppers outside Africa are sent to Stripe. Their payments land in Shelflyd’s Stripe account (not split to sellers).' : 'Those shoppers use Paystack instead.';
    case 'BANK_TRANSFER':
      return on ? 'Stores that added their bank details offer “Bank transfer” at checkout.' : 'Shoppers can’t pay stores by transfer any more. With online payments off too, stores can’t take orders.';
    case 'PLATFORM_TRANSFER':
      return on
        ? 'Sellers pay for the AI website build, domains and AI credit by transfer to the company account; you confirm each under Platform payments.'
        : 'Sellers pay for those online through Paystack (only works while Online payments is on).';
    case 'REQUIRE_SELLER_VERIFICATION':
      return on
        ? 'Stores whose owner hasn’t confirmed their email (and phone, while SMS is on) stop taking orders until they do. Their dashboard tells them how.'
        : 'Stores can take orders whether or not the owner has verified.';
    case 'IDENTITY_CHECKS':
      return on
        ? 'Sellers see “Confirm your identity” (BVN or NIN with a selfie). Dojah charges Shelflyd for each check; a seller gets 3 tries a day.'
        : 'Sellers can’t take an ID check. “Require an ID check” stops applying too.';
    case 'REQUIRE_SELLER_ID':
      return on
        ? 'Stores whose owner hasn’t passed an ID check stop taking orders until they do (or you approve them under ID checks).'
        : 'Stores can take orders without an ID check.';
    case 'SELLER_SIGNUPS':
      return on ? 'People can open new shops again.' : 'Nobody can open a new shop until you switch this back on. Existing stores aren’t affected.';
    case 'SETUP_REMINDERS':
      return on
        ? 'Stores that can’t sell yet get a “finish setting up” email at 10am: a day after registering, then two days later. Two at most per store.'
        : 'No more setup reminder emails. Ones already sent aren’t affected.';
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
            <p className="font-semibold text-(--d-ink)">{f.label}</p>
            <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', effective ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600')}>
              {effective ? 'On' : 'Off'}
            </span>
            {blocked && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                <AlertTriangle className="h-3 w-3" /> Needs setup
              </span>
            )}
            {f.changed && <span className="rounded-full bg-(--d-accent-soft) px-2 py-0.5 text-[11px] font-medium text-(--d-accent)">Changed from default</span>}
          </div>
          <p className="mt-1 text-sm text-(--d-muted)">{f.description}</p>
          {blocked && <p className="mt-1 text-xs text-amber-800">{f.setupProblem}</p>}
          {f.changedBy && (
            <p className="mt-1 text-[11px] text-(--d-faint)">
              Last changed by {f.changedBy} · {when(f.changedAt)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 pt-0.5">
          {busy && <Loader2 className="h-4 w-4 animate-spin text-(--d-muted)" />}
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
          <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 text-xs font-semibold text-(--d-accent) hover:underline" aria-expanded={open}>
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
    <div className="mt-3 space-y-3 rounded-xl bg-(--d-surface-2) p-4">
      <p className="text-xs text-(--d-muted)">
        An exception wins over the switch above for that store: turn it on for a few stores to try it out, or off for one store.
      </p>
      {f.overrides.length > 0 && (
        <ul className="space-y-1.5">
          {f.overrides.map((o) => (
            <li key={o.businessId} className="flex items-center gap-3 rounded-lg bg-(--d-surface) px-3 py-2 text-sm">
              <Store className="h-4 w-4 shrink-0 text-(--d-faint)" />
              <span className="min-w-0 flex-1">
                <span className="font-medium text-(--d-ink)">{o.businessName}</span>
                {o.note && <span className="block truncate text-xs text-(--d-muted)">{o.note}</span>}
              </span>
              <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', o.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}>
                {o.enabled ? 'On' : 'Off'} here
              </span>
              <button type="button" onClick={() => remove.mutate(o.businessId)} aria-label={`Remove the exception for ${o.businessName}`} className="rounded p-1 text-(--d-faint) hover:text-rose-600">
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
            className="bg-(--d-surface)"
          />
          {matches.length > 0 && (
            <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border bg-(--d-surface) shadow-lg">
              {matches.map((b) => (
                <li key={b.id}>
                  <button type="button" onClick={() => setPicked({ id: b.id, name: b.name })} className="w-full px-3 py-2 text-left text-sm hover:bg-(--d-surface-2)">
                    {b.name} <span className="text-xs text-(--d-faint)">{b.slug}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border bg-(--d-surface) p-0.5" role="radiogroup" aria-label="On or off for this store">
            {[true, false].map((v) => (
              <button
                key={String(v)}
                type="button"
                role="radio"
                aria-checked={enabled === v}
                onClick={() => setEnabled(v)}
                className={cn('rounded-md px-3 py-1 text-xs font-semibold', enabled === v ? 'bg-(--d-strong) text-white' : 'text-(--d-muted)')}
              >
                {v ? 'On for this store' : 'Off for this store'}
              </button>
            ))}
          </div>
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Why (optional)" className="h-8 min-w-40 flex-1 bg-(--d-surface) text-sm" />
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
    <section className="space-y-3 rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-semibold text-(--d-ink)">Site notice</p>
          <p className="text-sm text-(--d-muted)">A strip across the top of shelflyd.com and every seller’s dashboard, for maintenance or announcements.</p>
        </div>
        <Switch aria-label="Show the site notice" checked={draft.enabled} onCheckedChange={(enabled) => save.mutate({ ...draft, enabled })} disabled={save.isPending} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input value={draft.message} maxLength={240} onChange={(e) => setDraft({ ...draft, message: e.target.value })} placeholder="Scheduled maintenance tonight, 11pm to midnight." />
        <select
          value={draft.tone}
          onChange={(e) => setDraft({ ...draft, tone: e.target.value as SiteNotice['tone'] })}
          className="h-9 rounded-lg border bg-(--d-surface) px-2 text-sm"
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
      <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-(--d-muted)">Recent changes</h2>
      <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) text-sm shadow-card-md">
        {data.history.map((c, i) => (
          <li key={i} className="flex flex-wrap items-baseline gap-x-2 px-5 py-2.5">
            <span className="font-medium text-(--d-ink)">{c.label}</span>
            <span className="text-(--d-muted)">
              {c.action === 'default' ? 'back to the platform setting' : c.action === 'on' ? 'switched on' : 'switched off'}
              {c.businessName ? ` for ${c.businessName}` : ''}
            </span>
            <span className="ml-auto text-xs text-(--d-faint)">
              {c.changedBy} · {when(c.at)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
