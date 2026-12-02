'use client';

import { CreditCard, Landmark } from 'lucide-react';
import { cn } from '@/lib/utils';

export type PaymentMethod = 'PAYSTACK' | 'TRANSFER';

/**
 * How the shopper pays: card/bank via Paystack, or a bank transfer straight to the seller (with a receipt).
 * Methods the store can't take are shown but disabled, so the shopper knows why.
 */
export default function PaymentMethodPicker({
  value,
  onChange,
  cardAvailable,
  transferAvailable,
  transferBlockedReason,
}: {
  value: PaymentMethod;
  onChange: (m: PaymentMethod) => void;
  cardAvailable: boolean;
  transferAvailable: boolean;
  /** Why transfer can't be used for this order (e.g. courier delivery), if it can't. */
  transferBlockedReason?: string | null;
}) {
  const options = [
    {
      value: 'PAYSTACK' as const,
      label: 'Pay online',
      desc: cardAvailable ? 'Card, bank or USSD through Paystack' : 'Not available for this store yet',
      icon: CreditCard,
      disabled: !cardAvailable,
    },
    {
      value: 'TRANSFER' as const,
      label: 'Bank transfer',
      desc: !transferAvailable
        ? 'Not available for this store'
        : transferBlockedReason ?? "Transfer to the store's account, then upload your receipt",
      icon: Landmark,
      disabled: !transferAvailable || !!transferBlockedReason,
    },
  ];
  // A method the store can't take at all is left out (e.g. no online payments yet: transfer only).
  // One that's merely blocked for this order (courier delivery) stays, greyed, with the reason.
  const shown = options.filter((o) => (o.value === 'PAYSTACK' ? cardAvailable : transferAvailable));
  return (
    <div className="space-y-2.5" role="radiogroup" aria-label="Payment method">
      {shown.map(({ value: v, label, desc, icon: Icon, disabled }) => {
        const selected = value === v && !disabled;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(v)}
            className={cn(
              'flex w-full items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-colors',
              disabled && 'cursor-not-allowed opacity-55',
              selected ? 'border-[color:var(--sf-accent,#091426)] bg-[color:var(--sf-accent-soft,#f1f5f9)]' : 'border-border',
              !disabled && !selected && 'hover:border-muted-foreground',
            )}
          >
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                selected ? 'bg-[color:var(--sf-accent,#091426)] text-[color:var(--sf-accent-fg,#ffffff)]' : 'bg-muted text-muted-foreground',
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{label}</span>
              <span className="block text-xs text-muted-foreground">{desc}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
