'use client';

import { useQuery } from '@tanstack/react-query';
import { Ruler } from 'lucide-react';
import { measurementsApi, type MeasureHow, type MyPerson, type SaveSet } from '@/lib/api/custom-orders';
import { loginHref } from '@/lib/auth-redirect';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';

export type Form = { name: string; fields: string[] };

export interface MeasureState {
  how: MeasureHow | '';
  personIdx: number;
  unit: 'IN' | 'CM';
  values: Record<string, Record<string, string>>;
}

export const EMPTY_MEASURE: MeasureState = { how: '', personIdx: 0, unit: 'IN', values: {} };

/** The signed-in shopper's people with measurements saved on Shelflyd (none when signed out). */
export function useSavedPeople(): MyPerson[] {
  const { isAuthenticated } = useAuthStore();
  const { data } = useQuery({ queryKey: ['my-measurements'], queryFn: measurementsApi.mine, enabled: isAuthenticated });
  return (data ?? []).filter((p) => p.latest.length > 0);
}

function chosen(state: MeasureState, people: MyPerson[]) {
  return people[Math.min(state.personIdx, Math.max(0, people.length - 1))];
}

function setsOf(state: MeasureState, forms: Form[]): SaveSet[] {
  return forms.map((f) => ({
    garment: f.name,
    unit: state.unit,
    values: f.fields.map((label) => ({ label, value: (state.values[f.name]?.[label] ?? '').trim() })).filter((v) => v.value),
  })).filter((s) => s.values.length > 0);
}

/** What's still missing, in words for the button; null when ready. */
export function measureProblem(state: MeasureState, forms: Form[], people: MyPerson[]): string | null {
  if (!state.how) return 'Choose how you’ll give your measurements';
  if (state.how === 'SAVED' && !chosen(state, people)) return 'Choose saved measurements';
  if (state.how === 'SELF' && setsOf(state, forms).length === 0) return 'Fill in your measurements';
  return null;
}

/** The measurement part of an order or a join. */
export function measurePayload(state: MeasureState, forms: Form[], people: MyPerson[]): { measureHow: MeasureHow; personId?: number; sets?: SaveSet[] } {
  const p = chosen(state, people);
  return {
    measureHow: state.how as MeasureHow,
    personId: state.how === 'SAVED' && p ? (p.latest[0]?.personId ?? p.ids[0]) : undefined,
    sets: state.how === 'SELF' ? setsOf(state, forms) : undefined,
  };
}

/** Saved measurements, measure yourself with the store's forms, or be measured in person. */
export default function MeasureChooser({ state, onChange, forms, people, storeName }: {
  state: MeasureState;
  onChange: (next: MeasureState) => void;
  forms: Form[];
  people: MyPerson[];
  storeName: string;
}) {
  const { isAuthenticated } = useAuthStore();
  const set = (patch: Partial<MeasureState>) => onChange({ ...state, ...patch });
  const person = chosen(state, people);
  return (
    <div className="space-y-3">
      <div className="space-y-2" role="radiogroup" aria-label="How you'll give your measurements">
        <Choice active={state.how === 'SAVED'} onClick={() => set({ how: 'SAVED' })} title="Use my saved measurements"
          note={isAuthenticated ? (people.length ? people.map((p) => p.name).join(', ') : 'You have none saved on Shelflyd yet') : 'Measurements a tailor saved for you on Shelflyd'}
          disabled={isAuthenticated && people.length === 0} />
        <Choice active={state.how === 'SELF'} onClick={() => set({ how: 'SELF' })} title="Measure myself" note={forms.length ? forms.map((f) => f.name).join(', ') : 'With a tape measure'} disabled={forms.length === 0} />
        <Choice active={state.how === 'VISIT'} onClick={() => set({ how: 'VISIT' })} title="I'll be measured in person" note={`Visit ${storeName} or agree a measuring visit`} />
      </div>

      {state.how === 'SAVED' && !isAuthenticated && (
        <div className="rounded-2xl bg-muted/50 p-4 text-sm">
          <p>Sign in to use measurements saved on Shelflyd. Your choices here will need filling in again.</p>
          <a href={loginHref()} className="mt-2 inline-flex h-10 items-center rounded-xl bg-foreground px-4 font-semibold text-background">Sign in</a>
        </div>
      )}
      {state.how === 'SAVED' && isAuthenticated && people.length > 0 && (
        <div className="space-y-2">
          {people.length > 1 && (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Whose measurements">
              {people.map((p, i) => (
                <button key={p.ids.join('-')} type="button" role="radio" aria-checked={state.personIdx === i} onClick={() => set({ personIdx: i })}
                  className={cn('h-10 rounded-full px-4 text-sm font-semibold', state.personIdx === i ? 'bg-foreground text-background' : 'border border-border')}>
                  {p.name}{p.relation ? ` (${p.relation.toLowerCase()})` : ''}
                </button>
              ))}
            </div>
          )}
          {person && (
            <p className="rounded-2xl bg-muted/50 p-4 text-sm">
              {person.latest.map((s) => `${s.garment} (${s.takenBy})`).join(', ')}. {storeName} will be able to see these to sew for you; you can stop sharing later from your account.
            </p>
          )}
        </div>
      )}
      {state.how === 'SELF' && (
        <div className="space-y-4 rounded-2xl border border-border p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Measure over light clothing. It helps to have someone hold the tape.</p>
            <div className="flex shrink-0 rounded-lg border border-border p-0.5" role="radiogroup" aria-label="Unit">
              {(['IN', 'CM'] as const).map((u) => (
                <button key={u} type="button" role="radio" aria-checked={state.unit === u} onClick={() => set({ unit: u })}
                  className={cn('h-8 rounded-md px-3 text-xs font-semibold', state.unit === u ? 'bg-foreground text-background' : '')}>{u === 'IN' ? 'inches' : 'cm'}</button>
              ))}
            </div>
          </div>
          {forms.map((f) => (
            <fieldset key={f.name} className="space-y-2">
              <legend className="flex items-center gap-2 font-semibold"><Ruler className="h-4 w-4" aria-hidden="true" />{f.name}</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {f.fields.map((label) => (
                  <label key={label} className="block space-y-1 text-xs"><span className="text-muted-foreground">{label}</span>
                    <input value={state.values[f.name]?.[label] ?? ''} inputMode="decimal" maxLength={8}
                      onChange={(e) => set({ values: { ...state.values, [f.name]: { ...state.values[f.name], [label]: e.target.value } } })}
                      className="h-11 w-full rounded-lg border border-border bg-background px-2.5 text-[15px] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-primary" /></label>
                ))}
              </div>
            </fieldset>
          ))}
          <p className="text-xs text-muted-foreground">Leave out any you&apos;re not sure of. {storeName} can check them with you, and they&apos;re saved to your Shelflyd account for next time.</p>
        </div>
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
