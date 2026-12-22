'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, Ruler, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { asoEbiApi, measurementsApi, shortDay, type MeasureHow, type PublicGroup, type SaveSet } from '@/lib/api/custom-orders';
import { loginHref } from '@/lib/auth-redirect';
import { canOptimizeImage } from '@/lib/image';
import { formatMoney } from '@/lib/money';
import { cn, getApiError } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { SfLink, useStoreHref } from '../sf-link';
import { useStorefront } from '../storefront-context';

const field = 'h-12 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-primary';

/**
 * An aso-ebi guest's page, from the link the store or coordinator shared: pick a package, give measurements (saved,
 * measured yourself, or in person) and join. Each guest then pays for and follows their own outfit on their order page.
 */
export default function JoinGroup({ token }: { token: string }) {
  const { slug } = useStorefront();
  const { data: g, isLoading, isError } = useQuery({ queryKey: ['aso-ebi-public', token], queryFn: () => asoEbiApi.group(token), retry: false });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-10">
        <Skeleton className="h-56 rounded-3xl" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    );
  }
  if (isError || !g) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">We couldn&apos;t find that group</h1>
        <p className="mt-2 text-muted-foreground">The link may be incomplete. Open it again from the message you were sent.</p>
        <SfLink href={`/storefront/${slug}`} className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">Back to the store</SfLink>
      </div>
    );
  }
  return <JoinForm g={g} token={token} />;
}

function JoinForm({ g, token }: { g: PublicGroup; token: string }) {
  const router = useRouter();
  const storeHref = useStoreHref();
  const { isAuthenticated, user } = useAuthStore();
  const { data: myPeople } = useQuery({ queryKey: ['my-measurements'], queryFn: measurementsApi.mine, enabled: isAuthenticated });
  const withSets = (myPeople ?? []).filter((p) => p.latest.length > 0);

  const [pkgKey, setPkgKey] = useState(g.packages.length === 1 ? g.packages[0].key : '');
  // null = not typed yet: show what we know from the account.
  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [location, setLocation] = useState('');
  const [how, setHow] = useState<MeasureHow | ''>('');
  const [personIdx, setPersonIdx] = useState(0);
  const [unit, setUnit] = useState<'IN' | 'CM'>('IN');
  const [values, setValues] = useState<Record<string, Record<string, string>>>({});

  const nameValue = name ?? (user ? [user.firstName, user.lastName].filter(Boolean).join(' ') : '');
  const phoneValue = phone ?? user?.phone ?? '';
  const emailValue = email ?? user?.email ?? '';
  const pkg = g.packages.find((p) => p.key === pkgKey);
  const toPay = pkg ? Math.round((Number(pkg.price) * g.payPercent) / 100) : 0;
  const chosenPerson = withSets[Math.min(personIdx, Math.max(0, withSets.length - 1))];

  const sets: SaveSet[] = g.forms.map((f) => ({
    garment: f.name,
    unit,
    values: f.fields.map((label) => ({ label, value: (values[f.name]?.[label] ?? '').trim() })).filter((v) => v.value),
  })).filter((s) => s.values.length > 0);

  const join = useMutation({
    mutationFn: () => asoEbiApi.join(token, {
      name: nameValue.trim(),
      phone: phoneValue.trim(),
      email: emailValue.trim() || undefined,
      location: location.trim() || undefined,
      packageKey: pkgKey,
      measureHow: how as MeasureHow,
      personId: how === 'SAVED' && chosenPerson ? (chosenPerson.latest[0]?.personId ?? chosenPerson.ids[0]) : undefined,
      sets: how === 'SELF' ? sets : undefined,
    }),
    onSuccess: (order) => {
      toast.success(`You're in. Pay ${formatMoney(order.deposit)} to confirm your place.`);
      router.push(storeHref(`/storefront/${order.storeSlug}/custom/${order.token}`));
    },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t add you to the group. Try again.')),
  });

  const missing = !pkg ? 'Choose a package'
    : !nameValue.trim() ? 'Add your name'
    : !phoneValue.trim() ? 'Add your phone number'
    : !how ? 'Choose how you’ll give your measurements'
    : how === 'SAVED' && !chosenPerson ? 'Choose saved measurements'
    : how === 'SELF' && sets.length === 0 ? 'Fill in your measurements'
    : null;
  const pct = g.expectedCount ? Math.min(100, Math.round((g.joined / g.expectedCount) * 100)) : null;

  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 pb-16 pt-6 sm:pt-10">
      {g.photos.length > 0 && (
        <div className={cn('grid gap-2', g.photos.length > 1 && 'grid-cols-[2fr_1fr]')}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted">
            <Image src={g.photos[0]} alt="The group's style" fill priority sizes="(min-width: 640px) 576px, 100vw" className="object-cover" unoptimized={!canOptimizeImage(g.photos[0])} />
          </div>
          {g.photos.length > 1 && (
            <div className="grid gap-2">
              {g.photos.slice(1, 3).map((src) => (
                <div key={src} className="relative overflow-hidden rounded-2xl bg-muted">
                  <Image src={src} alt="Another view of the style" fill sizes="200px" className="object-cover" unoptimized={!canOptimizeImage(src)} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div>
        <p className="text-sm font-semibold text-primary">Aso-ebi{g.groupName ? ` · ${g.groupName}` : ''}</p>
        <h1 className="mt-1 text-balance text-2xl font-bold sm:text-3xl">{g.title}</h1>
        {g.styleNotes && <p className="mt-2 whitespace-pre-line text-muted-foreground">{g.styleNotes}</p>}
        <p className="mt-2 text-sm text-muted-foreground">
          {[g.eventDate && shortDay(g.eventDate), g.coordinatorFirstName && `Set up by ${g.coordinatorFirstName}`, `Made by ${g.storeName}`].filter(Boolean).join(' · ')}
        </p>
      </div>

      <div className="space-y-2 rounded-2xl bg-muted/50 p-4">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="flex items-center gap-2 font-semibold"><Users className="h-4 w-4" aria-hidden="true" />{g.expectedCount ? `${g.joined} of ${g.expectedCount} joined` : `${g.joined} joined`}</span>
          {g.joinBy && g.open && <span className="text-muted-foreground">Join and pay by {shortDay(g.joinBy)}</span>}
        </div>
        {pct !== null && (
          <div className="h-2 overflow-hidden rounded-full bg-border" role="progressbar" aria-valuenow={g.joined} aria-valuemin={0} aria-valuemax={g.expectedCount ?? undefined} aria-label="Guests joined">
            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>

      {!g.open ? (
        <p className="rounded-2xl border border-border p-5 text-[15px]">{g.closedReason}</p>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-bold">1. Choose your package</h2>
            <div className="space-y-2" role="radiogroup" aria-label="Package">
              {g.packages.map((p) => (
                <button key={p.key} type="button" role="radio" aria-checked={pkgKey === p.key} onClick={() => setPkgKey(p.key)}
                  className={cn('flex w-full items-center gap-3 rounded-2xl p-4 text-left',
                    pkgKey === p.key ? 'border-2 border-primary bg-primary/5' : 'border border-border')}>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{p.name}</span>
                    <span className="block text-sm text-muted-foreground">{p.note ?? (p.fabricByStore ? 'Group fabric included' : 'You bring the fabric')}</span>
                  </span>
                  <span className="font-bold tabular-nums">{formatMoney(p.price)}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">2. Your details</h2>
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
            {!emailValue.trim() && <p className="text-xs text-muted-foreground">Add an email to get the link to your order and payment reminders.</p>}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold">3. Your measurements</h2>
            <div className="space-y-2" role="radiogroup" aria-label="How you'll give your measurements">
              <Choice active={how === 'SAVED'} onClick={() => setHow('SAVED')} title="Use my saved measurements"
                note={isAuthenticated ? (withSets.length ? withSets.map((p) => p.name).join(', ') : 'You have none saved on Shelflyd yet') : 'Measurements a tailor saved for you on Shelflyd'}
                disabled={isAuthenticated && withSets.length === 0} />
              <Choice active={how === 'SELF'} onClick={() => setHow('SELF')} title="Measure myself" note={g.forms.length ? g.forms.map((f) => f.name).join(', ') : 'With a tape measure'} disabled={g.forms.length === 0} />
              <Choice active={how === 'VISIT'} onClick={() => setHow('VISIT')} title="I'll be measured in person" note={`Visit ${g.storeName} or agree a measuring visit`} />
            </div>

            {how === 'SAVED' && !isAuthenticated && (
              <div className="rounded-2xl bg-muted/50 p-4 text-sm">
                <p>Sign in to use measurements saved on Shelflyd. Your choices here will need filling in again.</p>
                <a href={loginHref()} className="mt-2 inline-flex h-10 items-center rounded-xl bg-foreground px-4 font-semibold text-background">Sign in</a>
              </div>
            )}
            {how === 'SAVED' && isAuthenticated && withSets.length > 0 && (
              <div className="space-y-2">
                {withSets.length > 1 && (
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Whose measurements">
                    {withSets.map((p, i) => (
                      <button key={p.ids.join('-')} type="button" role="radio" aria-checked={personIdx === i} onClick={() => setPersonIdx(i)}
                        className={cn('h-10 rounded-full px-4 text-sm font-semibold', personIdx === i ? 'bg-foreground text-background' : 'border border-border')}>
                        {p.name}{p.relation ? ` (${p.relation.toLowerCase()})` : ''}
                      </button>
                    ))}
                  </div>
                )}
                {chosenPerson && (
                  <p className="rounded-2xl bg-muted/50 p-4 text-sm">
                    {chosenPerson.latest.map((s) => `${s.garment} (${s.takenBy})`).join(', ')}. {g.storeName} will be able to see these to sew for you; you can stop sharing later from your account.
                  </p>
                )}
              </div>
            )}
            {how === 'SELF' && (
              <div className="space-y-4 rounded-2xl border border-border p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">Measure over light clothing. It helps to have someone hold the tape.</p>
                  <div className="flex shrink-0 rounded-lg border border-border p-0.5" role="radiogroup" aria-label="Unit">
                    {(['IN', 'CM'] as const).map((u) => (
                      <button key={u} type="button" role="radio" aria-checked={unit === u} onClick={() => setUnit(u)}
                        className={cn('h-8 rounded-md px-3 text-xs font-semibold', unit === u ? 'bg-foreground text-background' : '')}>{u === 'IN' ? 'inches' : 'cm'}</button>
                    ))}
                  </div>
                </div>
                {g.forms.map((f) => (
                  <fieldset key={f.name} className="space-y-2">
                    <legend className="flex items-center gap-2 font-semibold"><Ruler className="h-4 w-4" aria-hidden="true" />{f.name}</legend>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {f.fields.map((label) => (
                        <label key={label} className="block space-y-1 text-xs"><span className="text-muted-foreground">{label}</span>
                          <input value={values[f.name]?.[label] ?? ''} inputMode="decimal" maxLength={8}
                            onChange={(e) => setValues((v) => ({ ...v, [f.name]: { ...v[f.name], [label]: e.target.value } }))}
                            className="h-11 w-full rounded-lg border border-border bg-background px-2.5 text-[15px] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-primary" /></label>
                      ))}
                    </div>
                  </fieldset>
                ))}
                <p className="text-xs text-muted-foreground">Leave out any you&apos;re not sure of. {g.storeName} can check them with you, and they&apos;re saved to your Shelflyd account for next time.</p>
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-3xl border border-border p-5">
            <h2 className="text-lg font-bold">4. Join and pay</h2>
            {pkg ? (
              <p className="text-[15px]">
                {g.payPercent >= 100 ? <>You&apos;ll pay <strong>{formatMoney(toPay)}</strong> by transfer.</>
                  : <>You&apos;ll pay <strong>{formatMoney(toPay)}</strong> now ({g.payPercent}%) and <strong>{formatMoney(Number(pkg.price) - toPay)}</strong> before collection.</>}
              </p>
            ) : <p className="text-sm text-muted-foreground">Choose a package to see what you&apos;ll pay.</p>}
            <p className="text-sm text-muted-foreground">Next you&apos;ll get your own order page with {g.storeName}&apos;s account details and your payment reference{g.collectNote ? `. ${g.collectNote}` : ''}.</p>
            <button type="button" disabled={!!missing || join.isPending} onClick={() => join.mutate()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-60">
              {join.isPending ? 'Joining…' : missing ?? <><Check className="h-4 w-4" aria-hidden="true" /> Join the group</>}
            </button>
          </section>
        </>
      )}
    </div>
  );
}

function Choice({ active, onClick, title, note, disabled }: { active: boolean; onClick: () => void; title: string; note: string; disabled?: boolean }) {
  return (
    <button type="button" role="radio" aria-checked={active} onClick={onClick} disabled={disabled}
      className={cn('w-full rounded-2xl p-4 text-left disabled:opacity-50', active ? 'border-2 border-primary bg-primary/5' : 'border border-border')}>
      <span className="block font-semibold">{title}</span>
      <span className="block text-sm text-muted-foreground">{note}</span>
    </button>
  );
}
