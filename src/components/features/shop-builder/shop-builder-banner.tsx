'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Sparkles } from 'lucide-react';
import { shopBuilderApi } from '@/lib/api/shop-builder';
import { useMyAccess } from '@/hooks/use-my-access';

/** A one-line invitation to the AI shop builder, for owners (on the phone menu it is the way in). */
export default function ShopBuilderBanner() {
  const { isOwner } = useMyAccess();
  const { data } = useQuery({ queryKey: ['shop-builder'], queryFn: shopBuilderApi.overview, enabled: isOwner, meta: { silentError: true } });
  if (!isOwner || !data?.available) return null;
  const status = data.current?.status;
  const live = status === 'PAID' || status === 'BUILDING' || status === 'READY' || status === 'FAILED';
  const from = Math.min(...data.tiers.map((t) => t.price));
  return (
    <Link
      href="/dashboard/shop-builder"
      className="group mb-3 flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5 text-sm outline-none transition-colors hover:bg-primary/10 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Sparkles className="h-4 w-4 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        {live ? (
          <span className="font-medium">{status === 'READY' ? 'Your AI-built shop is ready to review' : status === 'FAILED' ? 'Your AI shop build needs a retry' : 'The AI is building your shop'}</span>
        ) : (
          <>
            <span className="font-medium">Let AI build your shop.</span>{' '}
            <span className="text-muted-foreground">Send your price list and photos; we add your products and design your store. From ₦{from.toLocaleString('en-NG')}.</span>
          </>
        )}
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
