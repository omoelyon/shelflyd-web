'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Suspense, use, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Mail, MessageCircle, Pencil, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ProductImagesField from '@/components/features/products/product-images-field';
import OrderForm from '@/components/features/custom-orders/order-form';
import SetCard from '@/components/features/custom-orders/set-card';
import { Card, Chip, CopyButton, Field, inputCls, orderChips, primaryBtn, secondaryBtn } from '@/components/features/custom-orders/ui';
import { customOrdersApi, dayOf, shortDay, waNumber, type CustomOrder, type SaveOrder } from '@/lib/api/custom-orders';
import { canOptimizeImage } from '@/lib/image';
import { formatMoney } from '@/lib/money';
import { cn, getApiError } from '@/lib/utils';

export default function CustomOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <OrderDetail id={Number(id)} />
    </Suspense>
  );
}

/** One order: send the link, move it through its stages, mark payments, post updates, and the measurements it uses. */
function OrderDetail({ id }: { id: number }) {
  const qc = useQueryClient();
  const justMade = useSearchParams().get('new') === '1';
  const { data: o, isLoading, isError } = useQuery({ queryKey: ['custom-order', id], queryFn: () => customOrdersApi.one(id), retry: false });
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const done = (next: CustomOrder, message?: string) => {
    qc.setQueryData(['custom-order', id], next);
    qc.invalidateQueries({ queryKey: ['custom-orders'] });
    if (message) toast.success(message);
  };
  const fail = (fallback: string) => (e: unknown) => toast.error(getApiError(e, fallback));

  const stage = useMutation({ mutationFn: (index: number) => customOrdersApi.stage(id, index), onSuccess: (n) => done(n, `Moved to ${n.stages[n.stageIndex].name}.`), onError: fail('We couldn’t move the order.') });
  const deposit = useMutation({ mutationFn: () => customOrdersApi.depositReceived(id), onSuccess: (n) => done(n, 'Deposit marked received.'), onError: fail('We couldn’t mark the deposit.') });
  const balance = useMutation({ mutationFn: () => customOrdersApi.balanceReceived(id), onSuccess: (n) => done(n, 'Marked paid in full.'), onError: fail('We couldn’t mark the payment.') });
  const resend = useMutation({ mutationFn: () => customOrdersApi.resend(id), onSuccess: (n) => done(n, 'Emailed to the customer.'), onError: fail('We couldn’t email the order.') });
  const refresh = useMutation({ mutationFn: () => customOrdersApi.refreshMeasurements(id), onSuccess: (n) => done(n, 'Using their latest measurements.'), onError: fail('We couldn’t update the measurements.') });
  const save = useMutation({ mutationFn: (body: SaveOrder) => customOrdersApi.update(id, body), onSuccess: (n) => { done(n, 'Order saved.'); setEditing(false); }, onError: fail('We couldn’t save the order.') });

  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  if (isError || !o) return <p className="text-sm text-(--d-muted)">We couldn&apos;t find that order.</p>;

  const open = o.status === 'SENT' || o.status === 'ACTIVE';
  const nextIndex = o.stageIndex + 1 < o.stages.length ? o.stageIndex + 1 : null;
  const first = o.customerName.split(/\s+/)[0];
  const waText = `Hi ${first}, here's your order: ${o.title}. Accept it, pay the deposit and follow its progress here: ${o.trackUrl}`;

  if (editing) {
    return (
      <div className="max-w-2xl space-y-5">
        <button type="button" onClick={() => setEditing(false)} className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to the order</button>
        <PageHeader title={`Edit ${o.code}`} subtitle={o.customerName} />
        <OrderForm order={o} saving={save.isPending} onSave={(body) => save.mutate(body)} />
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-5">
      <Link href={o.groupId ? `/dashboard/custom-orders/aso-ebi/${o.groupId}` : '/dashboard/custom-orders'} className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> {o.groupId ? 'Aso-ebi group' : 'Job board'}</Link>
      <PageHeader title={`${o.customerName} · ${o.title}`} subtitle={`${o.code}${o.readyBy ? ` · ready by ${shortDay(o.readyBy)}` : ''}${o.neededBy ? ` · needed ${shortDay(o.neededBy)}` : ''}`}
        badge={<span className="flex flex-wrap gap-1.5">{orderChips(o).map((c) => <Chip key={c.label} tone={c.tone}>{c.label}</Chip>)}</span>} />

      {o.paidClaim && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-sky-50 p-4 text-sm text-sky-950 dark:bg-sky-500/15 dark:text-sky-100">
          <p className="min-w-0 flex-1">
            <strong>{first} says they sent the {o.paidClaim === 'DEPOSIT' ? 'deposit' : 'balance'}</strong> ({formatMoney(o.paidClaim === 'DEPOSIT' ? o.deposit : o.balance)}, reference {o.code}). Check your account, then mark it received.
          </p>
          <button type="button" className={primaryBtn} disabled={deposit.isPending || balance.isPending}
            onClick={() => (o.paidClaim === 'DEPOSIT' ? deposit.mutate() : balance.mutate())}>
            {o.paidClaim === 'DEPOSIT' ? 'Deposit received' : 'Balance received'}
          </button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          {open && (justMade || !o.acceptedAt) && (
            <Card title={justMade ? 'Send the order to the customer' : 'Waiting for the customer to accept'}>
              <p className="text-sm text-(--d-muted)">{first} accepts the order, pays the deposit by transfer and follows it on this page.</p>
              <div className="flex flex-wrap gap-2">
                {o.customerPhone && (
                  <a href={`https://wa.me/${waNumber(o.customerPhone)}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer" className={primaryBtn}>
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> Send on WhatsApp
                  </a>
                )}
                <CopyButton text={o.trackUrl} />
                {o.customerEmail && <button type="button" className={secondaryBtn} disabled={resend.isPending} onClick={() => resend.mutate()}><Mail className="h-4 w-4" aria-hidden="true" /> Email it again</button>}
              </div>
            </Card>
          )}

          <Card title="Stages" action={open && nextIndex !== null ? (
            <button type="button" className={primaryBtn} disabled={stage.isPending} onClick={() => stage.mutate(nextIndex)}>
              Move to {o.stages[nextIndex].name}
            </button>
          ) : undefined}>
            <ol className="space-y-1">
              {o.stages.map((s, i) => (
                <li key={s.name + i}>
                  <button type="button" disabled={o.status === 'CANCELLED' || stage.isPending || s.current} onClick={() => stage.mutate(i)}
                    className={cn('flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm', !s.current && o.status !== 'CANCELLED' && 'hover:bg-(--d-surface-2)')}>
                    <span aria-hidden="true" className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                      s.current ? 'bg-(--d-accent) text-white' : s.done ? 'bg-emerald-600 text-white' : 'border-2 border-(--d-line) text-(--d-muted)')}>
                      {s.done && !s.current ? <Check className="h-3.5 w-3.5" /> : i + 1}
                    </span>
                    <span className={cn('flex-1', s.current ? 'font-bold' : s.done ? 'font-medium' : 'text-(--d-muted)')}>{s.name}</span>
                    <span className="text-xs text-(--d-muted)">{s.reachedAt ? dayOf(s.reachedAt) : s.done ? 'skipped' : ''}</span>
                  </button>
                </li>
              ))}
            </ol>
            {open && <p className="text-xs text-(--d-muted)">Tap any stage to move there. Reaching a stage with “Ready” in its name emails the customer that it’s ready.</p>}
          </Card>

          <Updates order={o} onDone={(n) => done(n, 'Update posted.')} />

          <Card title="Measurements" action={o.personId && open ? (
            <button type="button" className={secondaryBtn} disabled={refresh.isPending} onClick={() => refresh.mutate()}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Use latest</button>
          ) : undefined}>
            {o.measurements.length === 0 ? (
              <p className="text-sm text-(--d-muted)">No measurements on this order.{o.personId ? '' : ' Orders started from Take measurements carry them.'}</p>
            ) : (
              <>
                <p className="text-xs text-(--d-muted)">Kept with the order as they were when it was made, so later changes don&apos;t move it.</p>
                <div className="space-y-3">{o.measurements.map((s) => <SetCard key={s.id} set={s} compact />)}</div>
              </>
            )}
            {o.personId && <Link href={`/dashboard/custom-orders/measurements/take?person=${o.personId}`} className="text-sm font-semibold text-(--d-accent)">Measure again</Link>}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Payment">
            <dl className="space-y-2 text-sm">
              <Row label="Total" value={formatMoney(o.total)} />
              <Row label={o.depositPaidAt ? `Deposit · paid ${dayOf(o.depositPaidAt)}` : 'Deposit'} value={formatMoney(o.deposit)} good={!!o.depositPaidAt} />
              <div className="flex justify-between border-t border-dashed border-(--d-line) pt-2 font-bold"><dt>Balance</dt><dd className="tabular-nums">{formatMoney(o.balance)}</dd></div>
            </dl>
            {o.status !== 'CANCELLED' && (
              <div className="flex flex-col gap-2">
                {!o.depositPaidAt && Number(o.deposit) > 0 && open && (
                  <button type="button" className={secondaryBtn} disabled={deposit.isPending} onClick={() => deposit.mutate()}>Deposit received</button>
                )}
                {!o.balancePaidAt && (
                  <button type="button" className={secondaryBtn} disabled={balance.isPending} onClick={() => balance.mutate()}>Paid in full</button>
                )}
              </div>
            )}
          </Card>

          <Card title="Details" action={open ? <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit</button> : undefined}>
            {o.photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {o.photos.map((src) => (
                  <a key={src} href={src} target="_blank" rel="noreferrer" className="relative aspect-square overflow-hidden rounded-xl bg-(--d-surface-2)">
                    <Image src={src} alt="Style photo" fill sizes="110px" className="object-cover" unoptimized={!canOptimizeImage(src)} />
                  </a>
                ))}
              </div>
            )}
            <dl className="space-y-2 text-sm">
              {o.designNotes && <div><dt className="text-xs text-(--d-muted)">Design notes</dt><dd className="whitespace-pre-line">{o.designNotes}</dd></div>}
              <div><dt className="text-xs text-(--d-muted)">Fabric</dt><dd>{o.fabricBy === 'CUSTOMER' ? 'Customer brings it' : 'You supply it'}{o.fabricNote ? ` · ${o.fabricNote}` : ''}</dd></div>
              <div><dt className="text-xs text-(--d-muted)">Customer</dt><dd>{[o.customerName, o.customerPhone, o.customerEmail].filter(Boolean).join(' · ')}</dd></div>
              {(o.styleId || o.rush) && (
                <div><dt className="text-xs text-(--d-muted)">Ordered from your store</dt><dd>
                  {[o.packageName, o.rush && o.rushFee ? `rush fee ${formatMoney(o.rushFee)} included` : null, o.guestLocation, o.measureHow === 'SAVED' ? 'Shared saved measurements' : o.measureHow === 'SELF' ? 'Measured themself: check at fitting' : o.measureHow === 'VISIT' ? 'Coming to be measured' : null].filter(Boolean).join(' · ')}
                </dd></div>
              )}
              {o.groupId && (
                <div><dt className="text-xs text-(--d-muted)">Aso-ebi</dt><dd>
                  {[o.packageName, o.guestLocation, o.measureHow === 'SAVED' ? 'Shared saved measurements' : o.measureHow === 'SELF' ? 'Measured themself: check at fitting' : o.measureHow === 'VISIT' ? 'Coming to be measured' : null].filter(Boolean).join(' · ')}
                </dd></div>
              )}
              {o.cancelReason && <div><dt className="text-xs text-(--d-muted)">Why it was cancelled</dt><dd>{o.cancelReason}</dd></div>}
            </dl>
            {!open || justMade ? null : <CopyButton text={o.trackUrl} label="Copy tracking link" />}
            {open && <button type="button" onClick={() => setCancelling(true)} className="text-sm font-semibold text-rose-700 hover:underline dark:text-rose-300">Cancel order</button>}
          </Card>
        </div>
      </div>

      <CancelDialog open={cancelling} order={o} onClose={() => setCancelling(false)} onDone={(n) => { setCancelling(false); done(n, 'Order cancelled.'); }} />
    </div>
  );
}

function Row({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-(--d-muted)">{label}</dt>
      <dd className={cn('tabular-nums', good && 'font-semibold text-emerald-700 dark:text-emerald-300')}>{value}{good ? ' ✓' : ''}</dd>
    </div>
  );
}

function Updates({ order: o, onDone }: { order: CustomOrder; onDone: (n: CustomOrder) => void }) {
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [tell, setTell] = useState(true);
  const post = useMutation({
    mutationFn: () => customOrdersApi.postUpdate(o.id, { text: text.trim(), photo: photos[0] ?? null, tellCustomer: tell }),
    onSuccess: (n) => { setText(''); setPhotos([]); onDone(n); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t post the update.')),
  });
  return (
    <Card title="Updates for the customer">
      {o.status !== 'CANCELLED' && (
        <div className="space-y-3">
          <Field label="What's new">
            <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={2} className={cn(inputCls, 'h-auto py-2.5')} placeholder="Chest embroidery is done. Starting the cap tomorrow." />
          </Field>
          <ProductImagesField value={photos.slice(0, 1)} onChange={(u) => setPhotos(u.slice(-1))} onBusyChange={setBusy} />
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={tell} onChange={(e) => setTell(e.target.checked)} className="h-4 w-4 accent-(--d-accent)" /> Email the customer</label>
            <button type="button" className={primaryBtn} disabled={!text.trim() || busy || post.isPending} onClick={() => post.mutate()}>{post.isPending ? 'Posting…' : 'Post update'}</button>
          </div>
        </div>
      )}
      {o.updates.length > 0 && (
        <ul className="space-y-3 border-t border-(--d-line) pt-3">
          {o.updates.map((u) => (
            <li key={u.id} className="flex gap-3">
              {u.photo && (
                <a href={u.photo} target="_blank" rel="noreferrer" className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-(--d-surface-2)">
                  <Image src={u.photo} alt="Progress photo" fill sizes="64px" className="object-cover" unoptimized={!canOptimizeImage(u.photo)} />
                </a>
              )}
              <div className="min-w-0">
                <p className="text-xs text-(--d-muted)">{dayOf(u.at)}{u.stage ? ` · ${u.stage}` : ''}</p>
                <p className="text-sm">{u.text}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function CancelDialog({ open, order: o, onClose, onDone }: { open: boolean; order: CustomOrder; onClose: () => void; onDone: (n: CustomOrder) => void }) {
  const [reason, setReason] = useState('');
  const [tell, setTell] = useState(!!o.customerEmail);
  const cancel = useMutation({
    mutationFn: () => customOrdersApi.cancel(o.id, { reason: reason.trim() || undefined, tellCustomer: tell }),
    onSuccess: onDone,
    onError: (e) => toast.error(getApiError(e, 'We couldn’t cancel the order.')),
  });
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel {o.code}?</DialogTitle>
          <DialogDescription>
            {o.depositPaidAt ? `${o.customerName.split(/\s+/)[0]} paid a deposit of ${formatMoney(o.deposit)}. Shelflyd doesn't hold it: agree with them about returning it.` : 'The customer can no longer accept or pay for it.'}
          </DialogDescription>
        </DialogHeader>
        <Field label="Reason (optional)"><input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} className={inputCls} /></Field>
        {o.customerEmail && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={tell} onChange={(e) => setTell(e.target.checked)} className="h-4 w-4 accent-(--d-accent)" /> Email the customer</label>}
        <div className="flex justify-end gap-2">
          <button type="button" className={secondaryBtn} onClick={onClose}>Keep it</button>
          <button type="button" className={cn(primaryBtn, 'bg-rose-700')} disabled={cancel.isPending} onClick={() => cancel.mutate()}>Cancel order</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
