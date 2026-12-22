'use client';

import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { CustomOrder } from '@/lib/api/custom-orders';

/** Shared look for the custom-order screens in the dashboard. */
export const inputCls =
  'h-11 w-full rounded-xl border border-(--d-line) bg-(--d-surface) px-3 text-sm text-(--d-ink) outline-none placeholder:text-(--d-faint) focus-visible:ring-2 focus-visible:ring-(--d-accent) disabled:opacity-60';

export const primaryBtn =
  'inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-(--d-strong) px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50';

export const secondaryBtn =
  'inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-(--d-line) bg-(--d-surface) px-4 text-sm font-semibold text-(--d-ink) hover:bg-(--d-surface-2) disabled:opacity-50';

export function Card({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('space-y-4 rounded-2xl bg-(--d-surface) p-5 shadow-card-md', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-base font-bold text-(--d-ink)">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cn('flex flex-col gap-1.5 text-sm', className)}>
      <span className="font-medium text-(--d-ink-2)">{label}</span>
      {children}
      {hint && <span className="text-xs text-(--d-muted)">{hint}</span>}
    </label>
  );
}

type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info' | 'group';
const TONES: Record<Tone, string> = {
  neutral: 'bg-(--d-muted-bg) text-(--d-ink-3)',
  good: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  warn: 'bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300',
  bad: 'bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
  info: 'bg-sky-50 text-sky-900 dark:bg-sky-500/15 dark:text-sky-300',
  group: 'bg-violet-50 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
};

export function Chip({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold', TONES[tone])}>{children}</span>;
}

/** The chips that say what an order is waiting on, most urgent first. */
export function orderChips(o: CustomOrder): { tone: Tone; label: string }[] {
  const out: { tone: Tone; label: string }[] = [];
  if (o.status === 'CANCELLED') return [{ tone: 'neutral', label: 'Cancelled' }];
  if (o.late) out.push({ tone: 'bad', label: 'Late' });
  if (o.rush) out.push({ tone: 'warn', label: 'Rush' });
  if (o.paidClaim) out.push({ tone: 'info', label: o.paidClaim === 'DEPOSIT' ? 'Says deposit sent' : 'Says balance sent' });
  if (o.status === 'SENT' && !o.acceptedAt) out.push({ tone: 'neutral', label: 'Waiting for customer' });
  if (!o.depositPaidAt && Number(o.deposit) > 0 && !o.paidClaim) out.push({ tone: 'warn', label: 'Deposit waiting' });
  else if (o.balancePaidAt) out.push({ tone: 'good', label: 'Paid in full' });
  else if (o.depositPaidAt) out.push({ tone: 'good', label: 'Deposit paid' });
  return out;
}

export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--d-accent-soft) font-semibold text-(--d-accent)">
      {name.split(/\s+/).map((w) => w.charAt(0)).join('').slice(0, 2).toUpperCase()}
    </span>
  );
}

export function CopyButton({ text, label = 'Copy link' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className={secondaryBtn} onClick={async () => {
      try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { toast.error('Copy didn’t work. Select the link instead.'); }
    }}>
      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />} {copied ? 'Copied' : label}
    </button>
  );
}
