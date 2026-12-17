'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  sellerBookingsApi, type BookableService, type BookingSettings, type LocationMode, type SaveService, type StaffView,
} from '@/lib/api/bookings';
import { Switch } from '@/components/ui/switch';
import { cn, getApiError } from '@/lib/utils';
import ProductImagesField from '@/components/features/products/product-images-field';

type Opt = SaveService['options'][number];
type Addon = SaveService['addons'][number];

const WHERE: { value: LocationMode; label: string; hint: string }[] = [
  { value: 'AT_BUSINESS', label: 'At my place', hint: 'Studio, salon or shop' },
  { value: 'AT_CUSTOMER', label: "At the customer's", hint: 'Home service: they give an address' },
  { value: 'ONLINE', label: 'Online', hint: 'You send them a link' },
];

const LENGTHS = [15, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300, 360, 480, 600, 720];
const lengthLabel = (m: number) => `${Math.floor(m / 60) ? `${Math.floor(m / 60)}h` : ''}${m % 60 ? ` ${m % 60}m` : ''}`.trim();

function fromService(s: BookableService | null): SaveService {
  if (!s) {
    return {
      name: '', description: '', group: '', images: [], locationMode: 'AT_BUSINESS', kind: 'APPOINTMENT', capacity: null, hidden: false,
      paymentPlan: null, depositType: null, depositValue: null, questions: [],
      options: [{ name: 'Standard', staffId: null, durationMinutes: 60, price: 0 }], addons: [],
    };
  }
  return {
    name: s.name, description: s.description ?? '', group: s.group ?? '', images: s.images, locationMode: s.locationMode, kind: s.kind,
    capacity: s.capacity, hidden: s.hidden, paymentPlan: s.ownPaymentPlan, depositType: s.ownDepositType, depositValue: s.ownDepositValue,
    questions: s.questions,
    options: s.options.map((o) => ({ id: o.id, name: o.name, staffId: o.staffId, durationMinutes: o.durationMinutes, price: o.price })),
    addons: s.addons.map((a) => ({ id: a.id, name: a.name, durationMinutes: a.durationMinutes, price: a.price })),
  };
}

/**
 * Adding or editing a service, in the order an owner thinks about it: what it is, where it happens, who does it,
 * how long and how much, extras, what to ask the customer, and how they pay.
 */
export default function ServiceEditor({ service, staff, settings, groups, onClose }: {
  service: BookableService | null; staff: StaffView[]; settings: BookingSettings | undefined; groups: string[]; onClose: () => void;
}) {
  const qc = useQueryClient();
  const [s, setS] = useState<SaveService>(() => fromService(service));
  const [photosBusy, setPhotosBusy] = useState(false);
  const set = (patch: Partial<SaveService>) => setS((x) => ({ ...x, ...patch }));
  const setOpt = (i: number, patch: Partial<Opt>) => set({ options: s.options.map((o, j) => (j === i ? { ...o, ...patch } : o)) });
  const setAddon = (i: number, patch: Partial<Addon>) => set({ addons: s.addons.map((a, j) => (j === i ? { ...a, ...patch } : a)) });
  const isClass = s.kind === 'CLASS';
  const storeRule = settings ? (settings.paymentPlan === 'DEPOSIT'
    ? `deposit of ${settings.depositType === 'FIXED' ? `₦${Number(settings.depositValue ?? 0).toLocaleString('en-NG')}` : `${settings.depositValue}%`}`
    : 'full payment') : 'the store rule';

  const save = useMutation({
    mutationFn: () => {
      const body: SaveService = {
        ...s,
        name: s.name.trim(),
        group: s.group?.trim() || undefined,
        description: s.description?.trim() || undefined,
        questions: s.questions.map((q) => q.trim()).filter(Boolean),
        options: s.options.map((o, i) => ({ ...o, name: isClass ? 'Seat' : o.name.trim() || (o.staffId ? staff.find((m) => m.id === o.staffId)?.name ?? `Option ${i + 1}` : `Option ${i + 1}`) })),
        addons: s.addons.filter((a) => a.name.trim()).map((a) => ({ ...a, name: a.name.trim() })),
        capacity: isClass ? s.capacity : null,
      };
      return service ? sellerBookingsApi.updateService(service.id, body) : sellerBookingsApi.createService(body);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['booking-services'] });
      toast.success(service ? 'Saved.' : 'Service added. It’s on your store now.');
      onClose();
    },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t save the service.')),
  });

  const problems = [
    !s.name.trim() && 'Give the service a name.',
    s.options.some((o) => !(o.price > 0)) && 'Give each option a price.',
    isClass && !(Number(s.capacity) > 0) && 'Say how many seats the class has.',
    s.paymentPlan === 'DEPOSIT' && !(Number(s.depositValue) > 0) && 'Set the deposit.',
  ].filter(Boolean) as string[];

  return (
    <div className="max-w-2xl space-y-8 pb-28">
      <button type="button" onClick={onClose} className="inline-flex items-center gap-1.5 text-sm text-(--d-muted) hover:text-(--d-ink)">
        <ArrowLeft className="h-4 w-4" /> All services
      </button>
      <h2 className="text-xl font-semibold text-(--d-ink)">{service ? `Edit ${service.name}` : 'Add a service'}</h2>

      <section className="space-y-4">
        <Field label="Name"><input value={s.name} onChange={(e) => set({ name: e.target.value })} maxLength={120} placeholder="Studio makeup" className={input} /></Field>
        <Field label="Group (optional)" hint="Services with the same group are shown together, e.g. Bridal or Home service.">
          <input value={s.group ?? ''} onChange={(e) => set({ group: e.target.value })} maxLength={80} list="service-groups" placeholder="In-studio services" className={input} />
          <datalist id="service-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
        </Field>
        <Field label="Description (optional)">
          <textarea rows={3} value={s.description ?? ''} onChange={(e) => set({ description: e.target.value })} maxLength={2000}
            placeholder="What's included and who it's for" className={cn(input, 'h-auto py-2.5')} />
        </Field>
        <Field label="Photos of your work (optional)">
          <ProductImagesField value={s.images} onChange={(images) => set({ images })} onBusyChange={setPhotosBusy} />
        </Field>
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold text-(--d-ink)">Where it happens</h3>
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
          {WHERE.map((w) => (
            <button key={w.value} type="button" role="radio" aria-checked={s.locationMode === w.value} onClick={() => set({ locationMode: w.value })}
              className={cn('rounded-xl border p-3 text-left', s.locationMode === w.value ? 'border-(--d-accent) ring-1 ring-(--d-accent)' : 'border-(--d-line)')}>
              <span className="block text-sm font-semibold text-(--d-ink)">{w.label}</span>
              <span className="block text-xs text-(--d-muted)">{w.hint}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold text-(--d-ink)">Appointment or class</h3>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
          {(['APPOINTMENT', 'CLASS'] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={s.kind === k} onClick={() => set({ kind: k, capacity: k === 'CLASS' ? s.capacity ?? 8 : null })}
              className={cn('rounded-xl border p-3 text-left', s.kind === k ? 'border-(--d-accent) ring-1 ring-(--d-accent)' : 'border-(--d-line)')}>
              <span className="block text-sm font-semibold text-(--d-ink)">{k === 'APPOINTMENT' ? 'Appointment' : 'Class'}</span>
              <span className="block text-xs text-(--d-muted)">{k === 'APPOINTMENT' ? 'One customer picks a free time' : 'You set dates; people book a seat'}</span>
            </button>
          ))}
        </div>
        {isClass && (
          <Field label="Seats per class">
            <input type="number" min={1} max={500} value={s.capacity ?? ''} onChange={(e) => set({ capacity: e.target.value === '' ? null : Number(e.target.value) })} className={cn(input, 'w-32')} />
          </Field>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h3 className="font-semibold text-(--d-ink)">{isClass ? 'Price and length' : 'Options, length and price'}</h3>
          {!isClass && <p className="text-sm text-(--d-muted)">Add one per artist or size if the price or time differs, e.g. Biola ₦70,000 and Studio artist ₦45,000.</p>}
        </div>
        <div className="space-y-2">
          {s.options.map((o, i) => (
            <div key={o.id ?? `new-${i}`} className="grid grid-cols-2 gap-2 rounded-xl border border-(--d-line) p-3 sm:grid-cols-[1fr_1fr_auto_auto_auto] sm:items-end">
              {!isClass && staff.length > 0 && (
                <Field label="Who does it" small>
                  <select value={o.staffId ?? ''} onChange={(e) => { const id = e.target.value ? Number(e.target.value) : null; setOpt(i, { staffId: id, name: id ? staff.find((m) => m.id === id)?.name ?? o.name : o.name }); }} className={input}>
                    <option value="">Anyone (store calendar)</option>
                    {staff.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </Field>
              )}
              {!isClass && (staff.length === 0 || o.staffId == null) && (
                <Field label="Option name" small><input value={o.name} onChange={(e) => setOpt(i, { name: e.target.value })} maxLength={80} placeholder="Standard" className={input} /></Field>
              )}
              <Field label="Length" small>
                <select value={o.durationMinutes} onChange={(e) => setOpt(i, { durationMinutes: Number(e.target.value) })} className={input}>
                  {!LENGTHS.includes(o.durationMinutes) && <option value={o.durationMinutes}>{lengthLabel(o.durationMinutes)}</option>}
                  {LENGTHS.map((m) => <option key={m} value={m}>{lengthLabel(m)}</option>)}
                </select>
              </Field>
              <Field label="Price (₦)" small>
                <input type="number" min={0} inputMode="numeric" value={o.price || ''} onChange={(e) => setOpt(i, { price: Number(e.target.value) })} placeholder="45000" className={cn(input, 'sm:w-32')} />
              </Field>
              {!isClass && s.options.length > 1 && (
                <button type="button" aria-label="Remove this option" onClick={() => set({ options: s.options.filter((_, j) => j !== i) })}
                  className="flex h-11 w-11 items-center justify-center self-end rounded-lg hover:bg-red-50"><Trash2 className="h-4 w-4 text-red-700" /></button>
              )}
            </div>
          ))}
        </div>
        {!isClass && s.options.length < 12 && (
          <button type="button" onClick={() => set({ options: [...s.options, { name: '', staffId: null, durationMinutes: s.options[0]?.durationMinutes ?? 60, price: 0 }] })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-(--d-accent)"><Plus className="h-4 w-4" /> Add an option</button>
        )}
      </section>

      {!isClass && (
        <section className="space-y-3">
          <div>
            <h3 className="font-semibold text-(--d-ink)">Extras (optional)</h3>
            <p className="text-sm text-(--d-muted)">Things customers can add, e.g. lashes. They add time and price.</p>
          </div>
          {s.addons.map((a, i) => (
            <div key={a.id ?? `new-${i}`} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
              <Field label="Extra" small><input value={a.name} onChange={(e) => setAddon(i, { name: e.target.value })} maxLength={80} placeholder="Strip lashes" className={input} /></Field>
              <Field label="Adds" small>
                <select value={a.durationMinutes} onChange={(e) => setAddon(i, { durationMinutes: Number(e.target.value) })} className={input}>
                  {[0, 5, 10, 15, 20, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m === 0 ? 'No extra time' : `+${lengthLabel(m)}`}</option>)}
                </select>
              </Field>
              <Field label="Price (₦)" small><input type="number" min={0} value={a.price || ''} onChange={(e) => setAddon(i, { price: Number(e.target.value) })} placeholder="5000" className={cn(input, 'sm:w-28')} /></Field>
              <button type="button" aria-label="Remove this extra" onClick={() => set({ addons: s.addons.filter((_, j) => j !== i) })}
                className="flex h-11 w-11 items-center justify-center self-end rounded-lg hover:bg-red-50"><Trash2 className="h-4 w-4 text-red-700" /></button>
            </div>
          ))}
          {s.addons.length < 12 && (
            <button type="button" onClick={() => set({ addons: [...s.addons, { name: '', durationMinutes: 15, price: 0 }] })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-(--d-accent)"><Plus className="h-4 w-4" /> Add an extra</button>
          )}
        </section>
      )}

      <section className="space-y-3">
        <div>
          <h3 className="font-semibold text-(--d-ink)">Questions for the customer (optional)</h3>
          <p className="text-sm text-(--d-muted)">Asked when they book, e.g. &quot;Any skin allergies?&quot; or &quot;Do you have pets?&quot;</p>
        </div>
        {s.questions.map((q, i) => (
          <div key={i} className="flex gap-2">
            <input value={q} maxLength={200} onChange={(e) => set({ questions: s.questions.map((x, j) => (j === i ? e.target.value : x)) })} className={input} />
            <button type="button" aria-label="Remove this question" onClick={() => set({ questions: s.questions.filter((_, j) => j !== i) })}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-red-50"><Trash2 className="h-4 w-4 text-red-700" /></button>
          </div>
        ))}
        {s.questions.length < 5 && (
          <button type="button" onClick={() => set({ questions: [...s.questions, ''] })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-(--d-accent)"><Plus className="h-4 w-4" /> Add a question</button>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold text-(--d-ink)">How customers pay for this</h3>
        <select value={s.paymentPlan ?? ''} className={cn(input, 'sm:w-80')}
          onChange={(e) => { const plan = (e.target.value || null) as SaveService['paymentPlan']; set({ paymentPlan: plan, depositType: plan === 'DEPOSIT' ? s.depositType ?? 'PERCENT' : null, depositValue: plan === 'DEPOSIT' ? s.depositValue ?? 30 : null }); }}>
          <option value="">Use the store rule ({storeRule})</option>
          <option value="FULL">Full payment</option>
          <option value="DEPOSIT">A deposit</option>
        </select>
        {s.paymentPlan === 'DEPOSIT' && (
          <div className="flex flex-wrap gap-2">
            <select value={s.depositType ?? 'PERCENT'} onChange={(e) => set({ depositType: e.target.value as 'PERCENT' | 'FIXED' })} className={cn(input, 'w-44')}>
              <option value="PERCENT">A percentage</option>
              <option value="FIXED">A fixed amount (₦)</option>
            </select>
            <input type="number" min={1} value={s.depositValue ?? ''} onChange={(e) => set({ depositValue: e.target.value === '' ? null : Number(e.target.value) })} className={cn(input, 'w-32')} />
          </div>
        )}
      </section>

      <label className="flex items-center gap-3 text-sm font-medium text-(--d-ink)">
        <Switch checked={s.hidden} onCheckedChange={(hidden) => set({ hidden })} /> Hide from the store for now
      </label>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-(--d-line) bg-(--d-surface) px-4 py-3 md:left-[220px]">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-end gap-2">
          {problems[0] && <span className="mr-auto text-sm text-(--d-muted)">{problems[0]}</span>}
          <button type="button" onClick={onClose} className="h-11 rounded-xl px-4 text-sm font-semibold text-(--d-muted)">Cancel</button>
          <button type="button" disabled={problems.length > 0 || photosBusy || save.isPending} onClick={() => save.mutate()}
            className="h-11 rounded-xl bg-(--d-strong) px-5 text-sm font-semibold text-white disabled:opacity-50">
            {save.isPending ? 'Saving…' : service ? 'Save changes' : 'Add service'}
          </button>
        </div>
      </div>
    </div>
  );
}

const input = 'h-11 w-full rounded-xl border border-(--d-line) bg-(--d-surface) px-3 text-sm text-(--d-ink)';

function Field({ label, hint, small, children }: { label: string; hint?: string; small?: boolean; children: React.ReactNode }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className={cn('block font-medium text-(--d-ink)', small ? 'text-xs' : 'text-sm')}>{label}</span>
      {children}
      {hint && <span className="block text-xs text-(--d-muted)">{hint}</span>}
    </label>
  );
}
