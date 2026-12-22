'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Ruler } from 'lucide-react';
import ProductImagesField from '@/components/features/products/product-images-field';
import { customOrdersApi, measurementsApi, type CustomOrder, type SaveOrder } from '@/lib/api/custom-orders';
import { formatMoney } from '@/lib/money';
import { Avatar, Card, Field, inputCls, primaryBtn } from './ui';
import { cn } from '@/lib/utils';

interface Props {
  /** Editing this order; empty for a new one. */
  order?: CustomOrder;
  /** A new order for someone the store measured. */
  personId?: number | null;
  saving: boolean;
  onSave: (body: SaveOrder) => void;
}

/** The order itself: who it's for, what's being made, fabric, dates, price and deposit. */
export default function OrderForm({ order, personId, saving, onSave }: Props) {
  const editing = !!order;
  const pid = order?.personId ?? personId ?? null;
  const { data: person } = useQuery({ queryKey: ['measure-person', pid], queryFn: () => measurementsApi.person(pid!), enabled: !!pid && !editing });
  const { data: settings } = useQuery({ queryKey: ['custom-order-settings'], queryFn: customOrdersApi.settings });

  const [customerName, setCustomerName] = useState(order?.customerName ?? '');
  const [customerPhone, setCustomerPhone] = useState(order?.customerPhone ?? '');
  const [customerEmail, setCustomerEmail] = useState(order?.customerEmail ?? '');
  const [title, setTitle] = useState(order?.title ?? '');
  const [designNotes, setDesignNotes] = useState(order?.designNotes ?? '');
  const [photos, setPhotos] = useState<string[]>(order?.photos ?? []);
  const [photosBusy, setPhotosBusy] = useState(false);
  const [fabricBy, setFabricBy] = useState<'CUSTOMER' | 'STORE'>(order?.fabricBy ?? 'CUSTOMER');
  const [fabricNote, setFabricNote] = useState(order?.fabricNote ?? '');
  const [neededBy, setNeededBy] = useState(order?.neededBy ?? '');
  const [readyBy, setReadyBy] = useState(order?.readyBy ?? '');
  const [total, setTotal] = useState(order ? String(order.total) : '');
  const [deposit, setDeposit] = useState(order ? String(order.deposit) : '');
  const [depositTouched, setDepositTouched] = useState(editing);
  const [send, setSend] = useState(!editing);

  const pct = settings?.depositPercent ?? 50;
  const totalNum = Number(total.replace(/[^\d.]/g, '')) || 0;
  const suggested = Math.round((totalNum * pct) / 100);
  const depositValue = depositTouched ? deposit : totalNum ? String(suggested) : '';
  const depositPaid = !!order?.depositPaidAt;
  const hasEmail = !!(customerEmail.trim() || person?.person.email);
  const p = person?.person;
  const datesWrong = !!(neededBy && readyBy && readyBy > neededBy);
  const missingContact = !pid && !editing && (!customerName.trim() || (!customerPhone.trim() && !customerEmail.trim()));

  const submit = () => onSave({
    personId: editing ? undefined : pid,
    customerName: customerName.trim() || undefined,
    customerPhone: customerPhone.trim() || undefined,
    customerEmail: customerEmail.trim() || undefined,
    title: title.trim(),
    designNotes: designNotes.trim() || undefined,
    photos,
    fabricBy,
    fabricNote: fabricNote.trim() || undefined,
    neededBy: neededBy || null,
    readyBy: readyBy || null,
    total: totalNum,
    deposit: depositValue === '' ? null : Number(depositValue.replace(/[^\d.]/g, '')) || 0,
    send: send && hasEmail,
  });

  return (
    <div className="space-y-4">
      <Card title="Customer">
        {pid && !editing ? (
          p ? (
            <div className="flex items-center gap-3">
              <Avatar name={p.name} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p.relation ? `${p.name} (${p.relation.toLowerCase()} of ${p.contactName})` : p.contactName ?? p.name}</p>
                <p className="truncate text-sm text-(--d-muted)">{[p.phone, p.email].filter(Boolean).join(' · ')}</p>
              </div>
            </div>
          ) : <p className="text-sm text-(--d-muted)">Loading…</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer's name" className="sm:col-span-2"><input value={customerName} onChange={(e) => setCustomerName(e.target.value)} maxLength={120} className={inputCls} /></Field>
            <Field label="Phone"><input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} maxLength={40} inputMode="tel" className={inputCls} /></Field>
            <Field label="Email (optional)"><input value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} maxLength={160} type="email" className={inputCls} /></Field>
          </div>
        )}
        {pid && !editing && p && (
          <div className="flex items-center gap-2.5 rounded-xl bg-(--d-surface-2) px-3 py-2.5 text-sm">
            <Ruler className="h-4 w-4 shrink-0 text-(--d-accent)" aria-hidden="true" />
            <p className="flex-1">{p.latest.length ? <>Made with <strong>{p.latest.map((s) => s.garment).join(', ')}</strong> measurements</> : 'No measurements saved yet.'}</p>
            <Link href={`/dashboard/custom-orders/measurements/take?person=${pid}`} className="text-sm font-semibold text-(--d-accent)">{p.latest.length ? 'Measure again' : 'Measure now'}</Link>
          </div>
        )}
        {!pid && !editing && (
          <p className="text-xs text-(--d-muted)">Making clothes to their size? <Link href="/dashboard/custom-orders/measurements/take" className="font-semibold text-(--d-accent)">Take their measurements first</Link> and start the order from there.</p>
        )}
      </Card>

      <Card title="The order">
        <Field label="What are you making"><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={inputCls} placeholder="Kaftan and trouser, with cap" /></Field>
        <Field label="Style photos (optional)" hint="The style they want, or the embroidery">
          <ProductImagesField value={photos} onChange={setPhotos} onBusyChange={setPhotosBusy} />
        </Field>
        <Field label="Design notes (optional)">
          <textarea value={designNotes} onChange={(e) => setDesignNotes(e.target.value)} maxLength={1000} rows={3} className={cn(inputCls, 'h-auto py-2.5')} placeholder="Gold thread on the chest, studded cuffs" />
        </Field>
      </Card>

      <Card title="Fabric">
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Who brings the fabric">
          {([['CUSTOMER', 'Customer brings it'], ['STORE', 'I supply it']] as const).map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={fabricBy === v} onClick={() => setFabricBy(v)}
              className={cn('min-h-12 rounded-xl px-4 text-left text-sm font-semibold', fabricBy === v ? 'border-2 border-(--d-accent) bg-(--d-accent-soft)' : 'border border-(--d-line) bg-(--d-surface)')}>
              {label}
            </button>
          ))}
        </div>
        <Field label="Fabric notes (optional)">
          <input value={fabricNote} onChange={(e) => setFabricNote(e.target.value)} maxLength={200} className={inputCls}
            placeholder={fabricBy === 'CUSTOMER' ? '4 yards, bring it by 5 Jan' : 'Cream cashmere, included in the price'} />
        </Field>
      </Card>

      <Card title="Dates">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Needed by (optional)" hint="The day of their event"><input type="date" value={neededBy} onChange={(e) => setNeededBy(e.target.value)} className={inputCls} /></Field>
          <Field label="Ready by (you agree)"><input type="date" value={readyBy} onChange={(e) => setReadyBy(e.target.value)} className={inputCls} /></Field>
        </div>
        {datesWrong && <p className="text-sm text-rose-700 dark:text-rose-300">The ready date is after the day they need it.</p>}
      </Card>

      <Card title="Price and payment">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Total (₦)"><input value={total} onChange={(e) => setTotal(e.target.value)} inputMode="numeric" className={cn(inputCls, 'font-semibold tabular-nums')} placeholder="65000" /></Field>
          <Field label="Deposit to start (₦)" hint={depositPaid ? 'Already paid' : depositTouched ? undefined : `${pct}% of the total`}>
            <input value={depositValue} disabled={depositPaid} onChange={(e) => { setDepositTouched(true); setDeposit(e.target.value); }} inputMode="numeric"
              className={cn(inputCls, 'font-semibold tabular-nums')} />
          </Field>
        </div>
        {totalNum > 0 && <p className="text-sm text-(--d-muted)">Balance before collection: <strong className="text-(--d-ink)">{formatMoney(Math.max(0, totalNum - (Number(depositValue) || 0)))}</strong>. The customer pays by transfer, and you mark each payment received.</p>}
      </Card>

      <div className="space-y-3 rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
        <label className={cn('flex items-center gap-2 text-sm', !hasEmail && 'opacity-60')}>
          <input type="checkbox" checked={send && hasEmail} disabled={!hasEmail} onChange={(e) => setSend(e.target.checked)} className="h-4 w-4 accent-(--d-accent)" />
          {editing ? 'Email the updated order to the customer' : 'Email the order to the customer'}
          {!hasEmail && <span className="text-xs text-(--d-muted)">(no email: send the link on WhatsApp next)</span>}
        </label>
        <button type="button" className={primaryBtn} onClick={submit}
          disabled={saving || photosBusy || !title.trim() || totalNum <= 0 || datesWrong || missingContact}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Create order'}
        </button>
      </div>
    </div>
  );
}
