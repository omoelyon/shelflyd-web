'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Ruler } from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { customOrdersApi, dayOf, shortDay, unitLabel, type TrackedOrder } from '@/lib/api/custom-orders';
import { canOptimizeImage } from '@/lib/image';
import { formatMoney } from '@/lib/money';
import { cn, getApiError } from '@/lib/utils';
import { SfLink } from '../sf-link';
import { useStorefront } from '../storefront-context';

/**
 * The customer's page for a custom order, opened from the tailor's link with no sign-in: accept the order, pay the
 * deposit and balance by transfer (and say so), and follow it through the tailor's stages and updates.
 */
export default function TrackOrder({ token }: { token: string }) {
  const { slug } = useStorefront();
  const qc = useQueryClient();
  const { data: o, isLoading, isError } = useQuery({ queryKey: ['custom-track', token], queryFn: () => customOrdersApi.track(token), retry: false });
  const set = (next: TrackedOrder) => qc.setQueryData(['custom-track', token], next);
  const accept = useMutation({ mutationFn: () => customOrdersApi.accept(token), onSuccess: (n) => { set(n); toast.success('Order accepted.'); }, onError: (e) => toast.error(getApiError(e, 'We couldn’t accept the order.')) });
  const paid = useMutation({
    mutationFn: (what: 'DEPOSIT' | 'BALANCE') => customOrdersApi.paid(token, what),
    onSuccess: (n) => { set(n); toast.success(`We told ${n.storeName}. They'll confirm once it lands.`); },
    onError: (e) => toast.error(getApiError(e, 'That didn’t go through. Try again.')),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-10">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    );
  }
  if (isError || !o) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">We couldn&apos;t find that order</h1>
        <p className="mt-2 text-muted-foreground">The link may be incomplete. Open it again from the message you were sent.</p>
        <SfLink href={`/storefront/${slug}`} className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">Back to the store</SfLink>
      </div>
    );
  }

  const current = o.stages.find((s) => s.current);
  const depositDue = !o.depositPaidAt && Number(o.deposit) > 0;
  // Aso-ebi outfits are often paid in full to join: then it's "the payment", not a deposit.
  const upfrontInFull = Number(o.deposit) > 0 && Number(o.deposit) >= Number(o.total);
  const dueWord = upfrontInFull ? 'payment' : depositDue ? 'deposit' : 'balance';
  const payingWhat: 'DEPOSIT' | 'BALANCE' = depositDue ? 'DEPOSIT' : 'BALANCE';
  const amountDue = depositDue ? Number(o.deposit) : Number(o.balance);
  const heading = o.status === 'CANCELLED' ? 'This order was cancelled'
    : o.status === 'DONE' ? `${o.customerFirstName}, your order is complete`
    : !o.accepted ? `${o.customerFirstName}, here's your order`
    : `${o.customerFirstName}, your order is at: ${current?.name ?? 'in progress'}`;

  return (
    <div className="mx-auto max-w-xl space-y-5 px-4 pb-16 pt-6 sm:pt-10">
      <div>
        {o.rush && <p className="mb-1 mr-1.5 inline-flex rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-900 dark:text-amber-200">Rush</p>}
        {o.group && <p className="mb-1 inline-flex rounded-full bg-violet-500/10 px-2.5 py-0.5 text-xs font-semibold text-violet-800 dark:text-violet-300">Aso-ebi{o.packageName ? ` · ${o.packageName}` : ''}</p>}
        <p className="text-sm text-muted-foreground">Order {o.code} · {o.title}</p>
        <h1 className="mt-1 text-balance text-2xl font-bold sm:text-3xl">{heading}</h1>
        {(o.readyBy || o.neededBy) && o.status !== 'CANCELLED' && (
          <p className="mt-2 text-sm text-muted-foreground">
            {o.readyBy && <>Ready by <strong className="text-foreground">{shortDay(o.readyBy)}</strong></>}
            {o.readyBy && o.neededBy && ' · '}
            {o.neededBy && <>you need it {shortDay(o.neededBy)}</>}
          </p>
        )}
        {o.cancelReason && <p className="mt-2 text-sm text-muted-foreground">{o.cancelReason}</p>}
      </div>

      {o.measureHow === 'VISIT' && o.measurements.length === 0 && o.status === 'ACTIVE' && (
        <p className="flex items-start gap-2.5 rounded-2xl bg-sky-500/10 p-4 text-sm text-sky-900 dark:text-sky-200">
          <Ruler className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          You chose to be measured in person. Contact {o.storeName} to agree a time.
        </p>
      )}

      {!o.accepted && o.status === 'SENT' && (
        <section className="space-y-3 rounded-3xl border border-border p-5">
          <h2 className="font-bold">Check and accept</h2>
          <Details o={o} />
          <button type="button" disabled={accept.isPending} onClick={() => accept.mutate()}
            className="h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-60">
            {accept.isPending ? 'Accepting…' : `Accept order${depositDue ? ` and pay ${formatMoney(o.deposit)} deposit` : ''}`}
          </button>
        </section>
      )}

      {o.status !== 'CANCELLED' && (
        <section className="rounded-3xl border border-border p-5">
          <ol>
            {o.stages.map((s, i) => {
              const last = i === o.stages.length - 1;
              return (
                <li key={s.name + i} className="flex gap-3.5">
                  <div className="flex w-6 flex-col items-center">
                    <span aria-hidden="true" className={cn('flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold',
                      s.current ? 'bg-primary text-primary-foreground' : s.done ? 'bg-emerald-600 text-white' : 'border-2 border-border')}>
                      {s.done && !s.current ? <Check className="h-3.5 w-3.5" /> : null}
                    </span>
                    {!last && <span aria-hidden="true" className={cn('min-h-5 w-0.5 flex-1', s.done && !s.current ? 'bg-emerald-600' : 'bg-border')} />}
                  </div>
                  <div className={cn('flex-1', !last && 'pb-4')}>
                    <p className={cn('text-[15px]', s.current ? 'font-bold' : s.done ? 'font-medium' : 'text-muted-foreground')}>
                      {s.name}{s.current && o.status !== 'DONE' && <span className="sr-only"> (now)</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">{s.reachedAt ? dayOf(s.reachedAt) : s.current ? 'Now' : ''}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {o.updates.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold">Updates from {o.storeName}</h2>
          {o.updates.map((u) => (
            <div key={u.id} className="flex gap-3 rounded-2xl bg-muted/50 p-3.5">
              {u.photo && (
                <a href={u.photo} target="_blank" rel="noreferrer" className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                  <Image src={u.photo} alt="Progress photo" fill sizes="80px" className="object-cover" unoptimized={!canOptimizeImage(u.photo)} />
                </a>
              )}
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{dayOf(u.at)}{u.stage ? ` · ${u.stage}` : ''}</p>
                <p className="mt-0.5 text-sm">{u.text}</p>
              </div>
            </div>
          ))}
        </section>
      )}

      {o.status !== 'CANCELLED' && (
        <section className="space-y-3 rounded-3xl border border-border p-5">
          <h2 className="font-bold">Payment</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Total{o.rush && o.rushFee ? ` (includes ${formatMoney(o.rushFee)} rush fee)` : ''}</dt><dd className="tabular-nums">{formatMoney(o.total)}</dd></div>
            {Number(o.deposit) > 0 && !upfrontInFull && (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Deposit{o.depositPaidAt ? ` · received ${dayOf(o.depositPaidAt)}` : ''}</dt>
                <dd className={cn('tabular-nums', o.depositPaidAt && 'font-semibold text-emerald-700 dark:text-emerald-400')}>{formatMoney(o.deposit)}{o.depositPaidAt ? ' ✓' : ''}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-dashed border-border pt-2 text-[15px] font-bold">
              <dt>{o.balancePaidAt || (upfrontInFull && o.depositPaidAt) ? 'Paid in full' : o.depositPaidAt || Number(o.deposit) === 0 ? 'Balance before collection' : 'Still to pay'}</dt><dd className="tabular-nums">{formatMoney(o.balance)}</dd>
            </div>
          </dl>
          {!o.balancePaidAt && amountDue > 0 && (
            o.bank ? (
              <div className="space-y-3">
                <div className="rounded-2xl bg-muted/60 p-4 text-sm leading-relaxed">
                  <p>Transfer <strong>{formatMoney(amountDue)}</strong>{depositDue && !upfrontInFull ? ' (deposit)' : ''} to:</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2"><strong>{o.bank.bankName}</strong> · <span className="tabular-nums">{o.bank.accountNumber}</span><CopyNumber value={o.bank.accountNumber} /></p>
                  {o.bank.accountName && <p>Account name: {o.bank.accountName}</p>}
                  <p>Reference: <strong>{o.code}</strong></p>
                  {o.bank.note && <p className="mt-1 text-muted-foreground">{o.bank.note}</p>}
                </div>
                {o.paidClaim === payingWhat ? (
                  <p className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-800 dark:text-emerald-300">You said you sent it. {o.storeName} will confirm once it lands.</p>
                ) : (
                  <button type="button" disabled={paid.isPending} onClick={() => paid.mutate(payingWhat)}
                    className="h-12 w-full rounded-xl bg-foreground font-semibold text-background disabled:opacity-60">
                    {paid.isPending ? 'Sending…' : `I've sent the ${dueWord}`}
                  </button>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{o.storeName} will send you their account details to pay by transfer.</p>
            )
          )}
        </section>
      )}

      {o.accepted && (
        <details className="rounded-3xl border border-border p-5">
          <summary className="cursor-pointer font-bold">Order details</summary>
          <div className="mt-3"><Details o={o} /></div>
        </details>
      )}

      {o.measurements.length > 0 && (
        <details className="rounded-3xl border border-border p-5">
          <summary className="flex cursor-pointer items-center gap-2 font-bold"><Ruler className="h-4 w-4" aria-hidden="true" /> Made with your measurements</summary>
          <div className="mt-3 space-y-3">
            {o.measurements.map((s) => (
              <div key={s.id}>
                <p className="text-sm font-semibold">{s.garment} <span className="font-normal text-muted-foreground">· {dayOf(s.takenAt)} · {unitLabel(s.unit)}</span></p>
                <p className="mt-1 text-sm text-muted-foreground">{s.values.map((v) => `${v.label} ${v.value}`).join(' · ')}</p>
              </div>
            ))}
            <a href="/account/measurements" className="inline-block text-sm font-semibold text-primary underline-offset-2 hover:underline">See all your measurements on Shelflyd</a>
          </div>
        </details>
      )}
    </div>
  );
}

function Details({ o }: { o: TrackedOrder }) {
  return (
    <div className="space-y-3 text-sm">
      {o.photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {o.photos.map((src) => (
            <div key={src} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
              <Image src={src} alt="Style photo" fill sizes="150px" className="object-cover" unoptimized={!canOptimizeImage(src)} />
            </div>
          ))}
        </div>
      )}
      <dl className="space-y-1.5">
        <div><dt className="text-xs text-muted-foreground">What&apos;s being made</dt><dd className="font-medium">{o.title}</dd></div>
        {o.designNotes && <div><dt className="text-xs text-muted-foreground">Design</dt><dd className="whitespace-pre-line">{o.designNotes}</dd></div>}
        <div><dt className="text-xs text-muted-foreground">Fabric</dt><dd>{o.fabricBy === 'CUSTOMER' ? 'You bring the fabric' : `${o.storeName} supplies the fabric`}{o.fabricNote ? ` · ${o.fabricNote}` : ''}</dd></div>
        <div className="flex gap-6">
          <div><dt className="text-xs text-muted-foreground">Total</dt><dd className="font-semibold tabular-nums">{formatMoney(o.total)}</dd></div>
          {Number(o.deposit) > 0 && Number(o.deposit) < Number(o.total) && <div><dt className="text-xs text-muted-foreground">Deposit to start</dt><dd className="font-semibold tabular-nums">{formatMoney(o.deposit)}</dd></div>}
        </div>
      </dl>
    </div>
  );
}

export function CopyNumber({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" aria-label="Copy account number" onClick={async () => {
      try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* the number is on screen to type */ }
    }} className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2 text-xs font-semibold">
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? 'Copied' : 'Copy'}
    </button>
  );
}
