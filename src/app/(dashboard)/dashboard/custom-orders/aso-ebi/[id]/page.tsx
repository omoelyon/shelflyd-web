'use client';

import Link from 'next/link';
import { use, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bell, Lock, MessageCircle, Pencil, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, Chip, CopyButton, primaryBtn, secondaryBtn } from '@/components/features/custom-orders/ui';
import { asoEbiApi, customOrdersApi, shortDay, waNumber, type AsoEbiGroup, type CustomOrder } from '@/lib/api/custom-orders';
import { formatMoney } from '@/lib/money';
import { cn, getApiError } from '@/lib/utils';

/** One aso-ebi group: the links to share, who has joined, paid and been measured, and moving the whole group along. */
export default function AsoEbiGroupPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const qc = useQueryClient();
  const { data: g, isLoading, isError } = useQuery({ queryKey: ['aso-ebi', id], queryFn: () => asoEbiApi.one(id) });
  const set = (n: AsoEbiGroup) => { qc.setQueryData(['aso-ebi', id], n); qc.invalidateQueries({ queryKey: ['custom-orders'] }); };

  const setOpen = useMutation({ mutationFn: (open: boolean) => asoEbiApi.setOpen(id, open), onSuccess: (n) => { set(n); toast.success(n.open ? 'Group open for joining.' : 'Group closed to new guests.'); }, onError: (e) => toast.error(getApiError(e, 'That didn’t work.')) });
  const remind = useMutation({
    mutationFn: () => asoEbiApi.remind(id),
    onSuccess: (r) => toast.success(r.emailed ? `Emailed ${r.emailed} ${r.emailed === 1 ? 'guest' : 'guests'}.${r.withoutEmail ? ` ${r.withoutEmail} without email: use their WhatsApp buttons below.` : ''}` : 'No one to email. Use the WhatsApp buttons below.'),
    onError: (e) => toast.error(getApiError(e, 'We couldn’t send reminders.')),
  });
  const confirm = useMutation({
    mutationFn: (orderId: number) => customOrdersApi.depositReceived(orderId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['aso-ebi', id] }); qc.invalidateQueries({ queryKey: ['custom-orders'] }); toast.success('Payment confirmed. We emailed the guest.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t confirm the payment.')),
  });

  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  if (isError || !g) return <p className="rounded-2xl bg-(--d-surface) p-6 text-sm shadow-card-md">We couldn&apos;t find that group.</p>;

  const s = g.stats;
  const live = g.guests.filter((o) => o.status !== 'CANCELLED');
  const cancelled = g.guests.filter((o) => o.status === 'CANCELLED');
  const guestMessage = `Join the aso-ebi for ${g.label}${g.joinBy ? `. Pick your package and pay by ${shortDay(g.joinBy)}` : ''}: ${g.joinUrl}`;
  const coordinatorMessage = `Hi ${g.coordinatorName?.split(/\s+/)[0] ?? ''}, here's the aso-ebi link for ${g.label}. Send it to everyone in the group: ${g.joinUrl}\n\nYou can see who has joined and paid here: ${g.coordinatorUrl}`;

  return (
    <div className="max-w-6xl space-y-5">
      <Link href="/dashboard/custom-orders/aso-ebi" className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Aso-ebi</Link>
      <PageHeader title={g.label}
        subtitle={[g.styleNotes, g.eventDate && `event ${shortDay(g.eventDate)}`, g.joinBy && `join and pay by ${shortDay(g.joinBy)}`, g.readyBy && `ready by ${shortDay(g.readyBy)}`, g.coordinatorName && `coordinator ${g.coordinatorName}`].filter(Boolean).join(' · ')}
        badge={<Chip tone={g.open ? 'good' : 'neutral'}>{g.open ? 'Open' : 'Closed'}</Chip>} />

      <div className="flex flex-wrap gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(guestMessage)}`} target="_blank" rel="noreferrer" className={primaryBtn}><MessageCircle className="h-4 w-4" aria-hidden="true" /> Share guest link</a>
        <CopyButton text={g.joinUrl} label="Copy guest link" />
        {g.coordinatorPhone
          ? <a href={`https://wa.me/${waNumber(g.coordinatorPhone)}?text=${encodeURIComponent(coordinatorMessage)}`} target="_blank" rel="noreferrer" className={secondaryBtn}><MessageCircle className="h-4 w-4" aria-hidden="true" /> Send to coordinator</a>
          : <CopyButton text={g.coordinatorUrl} label="Copy coordinator link" />}
        {live.some((o) => !o.depositPaidAt && !o.paidClaim) && (
          <button type="button" className={secondaryBtn} disabled={remind.isPending} onClick={() => remind.mutate()}><Bell className="h-4 w-4" aria-hidden="true" /> Remind unpaid</button>
        )}
        <Link href={`/dashboard/custom-orders/aso-ebi/${g.id}/edit`} className={secondaryBtn}><Pencil className="h-4 w-4" aria-hidden="true" /> Edit</Link>
        <button type="button" className={secondaryBtn} disabled={setOpen.isPending} onClick={() => setOpen.mutate(!g.open)}>
          {g.open ? <><Lock className="h-4 w-4" aria-hidden="true" /> Close joining</> : <><Unlock className="h-4 w-4" aria-hidden="true" /> Reopen</>}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Joined" value={s.expected ? `${s.joined} of ${s.expected}` : String(s.joined)} />
        <Stat label="Paid" value={String(s.paid)} note={s.toConfirm ? `${s.toConfirm} to confirm` : undefined} alert={s.toConfirm > 0} />
        <Stat label="Measurements in" value={`${s.measured} of ${s.joined}`} note={s.waitingToMeasure ? `${s.waitingToMeasure} coming to be measured` : undefined} />
        <Stat label="Fabric to buy" value={s.fabricYards != null ? `${s.fabricYards} yards` : '—'} note={s.fabricYards == null ? 'Add yards per guest in Edit' : undefined} />
        <Stat label="Received" value={formatMoney(s.received)} note={`of ${formatMoney(s.due)}`} />
      </div>

      {live.length > 0 && <MoveAll group={g} onDone={set} />}

      <Card title="Guests">
        {live.length === 0 ? (
          <p className="text-sm text-(--d-muted)">No one has joined yet. Share the guest link{g.coordinatorName ? ` with ${g.coordinatorName.split(/\s+/)[0]}` : ''} to get started.</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-(--d-line) text-left text-xs text-(--d-muted)">
                    <th className="py-2 pr-3 font-semibold">Guest</th>
                    <th className="py-2 pr-3 font-semibold">Package</th>
                    <th className="py-2 pr-3 font-semibold">Measurements</th>
                    <th className="py-2 pr-3 text-right font-semibold">Amount</th>
                    <th className="py-2 pr-3 font-semibold">Payment</th>
                    <th className="py-2 font-semibold">Stage</th>
                  </tr>
                </thead>
                <tbody>
                  {live.map((o) => (
                    <tr key={o.id} className="border-b border-(--d-line) last:border-0">
                      <td className="py-3 pr-3"><GuestName o={o} /></td>
                      <td className="py-3 pr-3">{o.packageName}</td>
                      <td className="py-3 pr-3"><MeasureChip o={o} /></td>
                      <td className="py-3 pr-3 text-right tabular-nums">{formatMoney(o.deposit)}</td>
                      <td className="py-3 pr-3"><Payment o={o} busy={confirm.isPending} onConfirm={() => confirm.mutate(o.id)} label={g.label} /></td>
                      <td className="py-3"><Link href={`/dashboard/custom-orders/${o.id}`} className="font-medium text-(--d-accent) hover:underline">{o.stages[o.stageIndex]?.name ?? 'Open'}</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="space-y-3 md:hidden">
              {live.map((o) => (
                <li key={o.id} className="space-y-2 rounded-xl border border-(--d-line) p-3">
                  <div className="flex items-start justify-between gap-2">
                    <GuestName o={o} />
                    <span className="shrink-0 font-semibold tabular-nums">{formatMoney(o.deposit)}</span>
                  </div>
                  <p className="text-sm text-(--d-ink-3)">{o.packageName}</p>
                  <div className="flex flex-wrap items-center gap-2"><MeasureChip o={o} /><Payment o={o} busy={confirm.isPending} onConfirm={() => confirm.mutate(o.id)} label={g.label} /></div>
                  <Link href={`/dashboard/custom-orders/${o.id}`} className="inline-block text-sm font-medium text-(--d-accent)">At {o.stages[o.stageIndex]?.name ?? 'Open'} · open order</Link>
                </li>
              ))}
            </ul>
          </>
        )}
        {cancelled.length > 0 && <p className="text-xs text-(--d-muted)">Cancelled: {cancelled.map((o) => o.customerName).join(', ')}</p>}
      </Card>

      <Card title="Packages">
        <ul className="space-y-1.5 text-sm">
          {g.packages.map((p) => (
            <li key={p.key} className="flex justify-between gap-3"><span>{p.name}{p.note ? <span className="text-(--d-muted)"> · {p.note}</span> : null}</span><span className="font-semibold tabular-nums">{formatMoney(p.price)}</span></li>
          ))}
        </ul>
        <p className="text-xs text-(--d-muted)">{g.payPercent >= 100 ? 'Guests pay in full to join.' : `Guests pay ${g.payPercent}% to join.`} Measurements: {g.garments.length ? g.garments.join(', ') : 'none chosen'}.</p>
      </Card>
    </div>
  );
}

function Stat({ label, value, note, alert }: { label: string; value: string; note?: string; alert?: boolean }) {
  return (
    <div className={cn('rounded-2xl bg-(--d-surface) p-4 shadow-card-md', alert && 'ring-2 ring-sky-200 dark:ring-sky-500/40')}>
      <p className="text-xs text-(--d-muted)">{label}</p>
      <p className="mt-1 font-display text-xl font-bold tabular-nums">{value}</p>
      {note && <p className="mt-0.5 text-xs text-(--d-muted)">{note}</p>}
    </div>
  );
}

function GuestName({ o }: { o: CustomOrder }) {
  return (
    <div className="min-w-0">
      <Link href={`/dashboard/custom-orders/${o.id}`} className="font-semibold text-(--d-ink) hover:underline">{o.customerName}</Link>
      <p className="text-xs text-(--d-muted)">{[o.guestLocation, o.code].filter(Boolean).join(' · ')}</p>
    </div>
  );
}

function MeasureChip({ o }: { o: CustomOrder }) {
  if (o.measured) return o.measureHow === 'SELF' ? <Chip tone="warn">Self-measured · check</Chip> : <Chip tone="good">Measurements in</Chip>;
  if (o.measureHow === 'VISIT') return (
    <span className="inline-flex items-center gap-2">
      <Chip tone="info">Coming to be measured</Chip>
      {o.personId && <Link href={`/dashboard/custom-orders/measurements/take?person=${o.personId}`} className="text-xs font-semibold text-(--d-accent)">Measure</Link>}
    </span>
  );
  return <Chip>Not yet</Chip>;
}

function Payment({ o, busy, onConfirm, label }: { o: CustomOrder; busy: boolean; onConfirm: () => void; label: string }) {
  if (o.balancePaidAt || o.depositPaidAt) return <Chip tone="good">{o.balancePaidAt || Number(o.deposit) >= Number(o.total) ? 'Paid' : 'Part paid'}</Chip>;
  if (o.paidClaim) {
    return (
      <button type="button" disabled={busy} onClick={onConfirm} className="inline-flex h-8 items-center rounded-lg bg-(--d-strong) px-3 text-xs font-semibold text-white disabled:opacity-50">
        Confirm {formatMoney(o.deposit)}
      </button>
    );
  }
  const text = `Hi ${o.customerName.split(/\s+/)[0]}, a reminder to pay ${formatMoney(o.deposit)} for your ${label} outfit (reference ${o.code}). Details here: ${o.trackUrl}`;
  return (
    <span className="inline-flex items-center gap-2">
      <Chip tone="bad">Not paid</Chip>
      {o.customerPhone && <a href={`https://wa.me/${waNumber(o.customerPhone)}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-(--d-accent)">WhatsApp</a>}
    </span>
  );
}

function MoveAll({ group: g, onDone }: { group: AsoEbiGroup; onDone: (n: AsoEbiGroup) => void }) {
  const [stage, setStage] = useState(g.stages[1] ?? g.stages[0] ?? '');
  const [paidOnly, setPaidOnly] = useState(true);
  const move = useMutation({
    mutationFn: () => asoEbiApi.moveAll(g.id, stage, paidOnly),
    onSuccess: (n) => { onDone(n); toast.success(`Moved to ${stage}.`); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t move the outfits.')),
  });
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-(--d-surface) p-4 shadow-card-md">
      <label className="flex items-center gap-2 text-sm font-medium">
        Move the group to
        <select value={stage} onChange={(e) => setStage(e.target.value)} className="h-10 rounded-xl border border-(--d-line) bg-(--d-surface) px-3 text-sm">
          {g.stages.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={paidOnly} onChange={(e) => setPaidOnly(e.target.checked)} className="h-4 w-4 accent-(--d-accent)" />
        Only guests who have paid
      </label>
      <button type="button" className={secondaryBtn} disabled={move.isPending || !stage} onClick={() => move.mutate()}>{move.isPending ? 'Moving…' : 'Move'}</button>
      <span className="text-xs text-(--d-muted)">Outfits already past this stage stay where they are.</span>
    </div>
  );
}
