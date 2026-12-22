'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CalendarDays, Check, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { addDays, quoteStyle, shortDay, stylesApi } from '@/lib/api/custom-orders';
import { canOptimizeImage } from '@/lib/image';
import { formatMoney } from '@/lib/money';
import { cn, getApiError } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { SfLink, useStoreHref } from '../sf-link';
import { useStorefront } from '../storefront-context';
import MeasureChooser, { EMPTY_MEASURE, measurePayload, measureProblem, useSavedPeople, type MeasureState } from './measure-chooser';

const field = 'h-12 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-primary';

/**
 * A made-to-measure style on the store's page: pick an option, say when you need it (we show when it can be ready, or
 * the rush fee to make it sooner), give measurements and order. Then the deposit is paid by transfer on the order page.
 */
export default function StyleOrderPage({ id }: { id: number }) {
  const { slug } = useStorefront();
  const { data, isLoading, isError } = useQuery({ queryKey: ['storefront-live', slug, 'style', id], queryFn: () => stylesApi.style(slug, id), retry: false });
  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">This style isn&apos;t available</h1>
        <p className="mt-2 text-muted-foreground">The store may have taken it down.</p>
        <SfLink href={`/storefront/${slug}`} className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">Back to the store</SfLink>
      </div>
    );
  }
  return <OrderForm d={data} />;
}

function OrderForm({ d }: { d: Awaited<ReturnType<typeof stylesApi.style>> }) {
  const { slug } = useStorefront();
  const router = useRouter();
  const storeHref = useStoreHref();
  const { user } = useAuthStore();
  const people = useSavedPeople();
  const s = d.style;
  const [photo, setPhoto] = useState(0);
  const [optKey, setOptKey] = useState(s.options.length === 1 ? s.options[0].key : '');
  const [neededBy, setNeededBy] = useState('');
  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [measure, setMeasure] = useState<MeasureState>(EMPTY_MEASURE);

  const nameValue = name ?? (user ? [user.firstName, user.lastName].filter(Boolean).join(' ') : '');
  const phoneValue = phone ?? user?.phone ?? '';
  const emailValue = email ?? user?.email ?? '';
  const opt = s.options.find((o) => o.key === optKey);
  const price = opt ? Number(opt.price) : 0;
  const q = quoteStyle(d.terms, s.earliest, neededBy || null, price);
  const total = price + (q.rush ? q.rushFee : 0);
  const deposit = Math.round((total * d.terms.depositPercent) / 100);

  const order = useMutation({
    mutationFn: () => stylesApi.order(slug, s.id, {
      optionKey: optKey,
      neededBy: neededBy || null,
      name: nameValue.trim(),
      phone: phoneValue.trim(),
      email: emailValue.trim() || undefined,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      ...measurePayload(measure, d.forms, people),
    }),
    onSuccess: (o) => {
      toast.success(Number(o.deposit) > 0 ? `Order placed. Pay ${formatMoney(o.deposit)} to get it started.` : 'Order placed.');
      router.push(storeHref(`/storefront/${o.storeSlug}/custom/${o.token}`));
    },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t place the order. Try again.')),
  });

  const missing = !opt ? 'Choose an option'
    : !q.possible ? 'Choose a later date'
    : !nameValue.trim() ? 'Add your name'
    : !phoneValue.trim() ? 'Add your phone number'
    : measureProblem(measure, d.forms, people);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:pt-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-muted">
            {s.photos[photo] && <Image src={s.photos[photo]} alt={s.name} fill priority sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" unoptimized={!canOptimizeImage(s.photos[photo])} />}
          </div>
          {s.photos.length > 1 && (
            <div className="flex gap-2">
              {s.photos.map((src, i) => (
                <button key={src} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={photo === i} onClick={() => setPhoto(i)}
                  className={cn('relative h-16 w-16 overflow-hidden rounded-xl bg-muted', photo === i ? 'ring-2 ring-primary' : 'opacity-80')}>
                  <Image src={src} alt="" fill sizes="64px" className="object-cover" unoptimized={!canOptimizeImage(src)} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <p className="text-sm font-semibold text-primary">Made to measure by {d.storeName}</p>
            <h1 className="mt-1 text-balance text-2xl font-bold sm:text-3xl">{s.name}</h1>
            <p className="mt-1 text-lg">From <span className="font-bold tabular-nums">{formatMoney(s.fromPrice)}</span></p>
            {s.description && <p className="mt-3 whitespace-pre-line text-muted-foreground">{s.description}</p>}
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">1. Choose an option</h2>
            <div className="space-y-2" role="radiogroup" aria-label="Option">
              {s.options.map((o) => (
                <button key={o.key} type="button" role="radio" aria-checked={optKey === o.key} onClick={() => setOptKey(o.key)}
                  className={cn('flex w-full items-center gap-3 rounded-2xl p-4 text-left', optKey === o.key ? 'border-2 border-primary bg-primary/5' : 'border border-border')}>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{o.name}</span>
                    <span className="block text-sm text-muted-foreground">{o.note ?? (o.fabricByStore ? 'Fabric included' : 'You bring the fabric')}</span>
                  </span>
                  <span className="font-bold tabular-nums">{formatMoney(o.price)}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">2. When do you need it?</h2>
            <p className="flex items-center gap-2 text-sm"><CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" /> It can be ready from <strong>{shortDay(s.earliest)}</strong>.</p>
            <label className="block space-y-1.5 text-sm"><span className="font-medium">The date you need it (optional)</span>
              <input type="date" value={neededBy} min={addDays(d.terms.today, 1)} onChange={(e) => setNeededBy(e.target.value)} className={field} /></label>
            {neededBy && q.possible && !q.rush && q.readyBy && <p className="rounded-2xl bg-emerald-500/10 p-3 text-sm text-emerald-900 dark:text-emerald-200">Ready by <strong>{shortDay(q.readyBy)}</strong>, in time for {shortDay(neededBy)}.</p>}
            {q.rush && q.readyBy && (
              <p className="flex items-start gap-2 rounded-2xl bg-amber-500/10 p-3 text-sm text-amber-950 dark:text-amber-100">
                <Zap className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>That&apos;s sooner than usual. With a rush fee of <strong>{formatMoney(q.rushFee)}</strong> ({d.terms.rushPercent}%), it&apos;ll be ready by <strong>{shortDay(q.readyBy)}</strong>.</span>
              </p>
            )}
            {!q.possible && <p className="rounded-2xl bg-rose-500/10 p-3 text-sm text-rose-900 dark:text-rose-200" role="alert">{q.problem}</p>}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">3. Your measurements</h2>
            <MeasureChooser state={measure} onChange={setMeasure} forms={d.forms} people={people} storeName={d.storeName} />
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">4. Your details</h2>
            <label className="block space-y-1.5 text-sm"><span className="font-medium">Your name</span>
              <input value={nameValue} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" className={field} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5 text-sm"><span className="font-medium">Phone (WhatsApp)</span>
                <input value={phoneValue} onChange={(e) => setPhone(e.target.value)} maxLength={40} inputMode="tel" autoComplete="tel" className={field} /></label>
              <label className="block space-y-1.5 text-sm"><span className="font-medium">Email (optional)</span>
                <input value={emailValue} onChange={(e) => setEmail(e.target.value)} maxLength={160} type="email" autoComplete="email" className={field} /></label>
            </div>
            <label className="block space-y-1.5 text-sm"><span className="font-medium">Where are you? (optional)</span>
              <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={120} placeholder="Ibadan, Lagos, London…" className={field} /></label>
            <label className="block space-y-1.5 text-sm"><span className="font-medium">Anything the tailor should know? (optional)</span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={3} placeholder="Colour of the embroidery, a looser fit…" className={cn(field, 'h-auto py-2.5')} /></label>
          </section>

          <section className="space-y-3 rounded-3xl border border-border p-5">
            <h2 className="text-lg font-bold">5. Order</h2>
            {opt ? (
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">{opt.name}</dt><dd className="tabular-nums">{formatMoney(price)}</dd></div>
                {q.rush && <div className="flex justify-between"><dt className="text-muted-foreground">Rush fee</dt><dd className="tabular-nums">{formatMoney(q.rushFee)}</dd></div>}
                <div className="flex justify-between border-t border-dashed border-border pt-1.5 text-[15px] font-bold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(total)}</dd></div>
                {deposit > 0 && deposit < total && <div className="flex justify-between"><dt className="text-muted-foreground">Deposit to start ({d.terms.depositPercent}%)</dt><dd className="font-semibold tabular-nums">{formatMoney(deposit)}</dd></div>}
              </dl>
            ) : <p className="text-sm text-muted-foreground">Choose an option to see the total.</p>}
            <p className="text-sm text-muted-foreground">Next you&apos;ll get your own order page with {d.storeName}&apos;s account details and your payment reference, and you can follow it as it&apos;s made.</p>
            <button type="button" disabled={!!missing || order.isPending} onClick={() => order.mutate()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-60">
              {order.isPending ? 'Placing order…' : missing ?? <><Check className="h-4 w-4" aria-hidden="true" /> Place order</>}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
