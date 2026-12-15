'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Layers } from 'lucide-react';
import { useSetsVariant } from '@/lib/cart-sets';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

// The builder (product search, unit pickers, its dialog) is a separate download: most shoppers never open it.
const load = () => import('./set-builder-dialog');
const preload = () => void load();
const SetBuilderDialog = dynamic(() => load().then((m) => m.SetBuilderDialog), { ssr: false });

export interface BuildSetButtonProps {
  businessId: number;
  businessName?: string;
  /** How loudly the entry point shows itself. */
  appearance?: 'link' | 'outline';
  className?: string;
  label?: string;
  /** Start with this item already in the set. */
  initialItem?: { productId: number; unitId: number };
}

/** Design 2's entry point. Renders nothing unless Design 2 is switched on. */
export function BuildSetButton({
  businessId,
  businessName,
  appearance = 'link',
  className,
  label = 'Build a set',
  initialItem,
}: BuildSetButtonProps) {
  const { design2 } = useSetsVariant();
  const [open, setOpenState] = useState(false);
  const [opened, setOpened] = useState(false);
  const setOpen = (next: boolean) => {
    if (next) setOpened(true);
    setOpenState(next);
  };
  if (!design2) return null;
  return (
    <>
      {appearance === 'outline' ? (
        <Button type="button" variant="outline" className={cn('gap-2', className)} onClick={() => setOpen(true)} onPointerEnter={preload}>
          <Layers className="h-4 w-4" aria-hidden="true" />
          {label}
        </Button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)} onPointerEnter={preload}
          className={cn('inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[color:var(--sf-accent-text,#0058be)] hover:underline', className)}
        >
          <Layers className="h-4 w-4" aria-hidden="true" />
          {label}
        </button>
      )}
      {/* Downloaded on the first tap, then kept mounted so it can animate closed. */}
      {opened && <SetBuilderDialog
        businessId={businessId}
        businessName={businessName}
        open={open}
        onOpenChange={setOpen}
        initialItem={initialItem}
      />}
    </>
  );
}
