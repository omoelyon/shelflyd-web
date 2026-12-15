'use client';

import { use } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { ShoppingCart, ArrowLeft } from 'lucide-react';
import { SfLink as Link } from '@/components/storefront/sf-link';
import {
  CartLinesList,
  CartMessage,
  CartStockAlert,
  CartTotalBar,
  useStorefrontCart,
} from '@/components/storefront/cart-panel';
import { useStorefront } from '@/components/storefront/storefront-context';

interface Props {
  params: Promise<{ slug: string }>;
}

export default function StorefrontCartPage({ params }: Props) {
  const { slug } = use(params);
  const { design } = useStorefront();
  const state = useStorefrontCart(slug);
  const { cart } = state;

  if (state.isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 space-y-4">
        {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
      </div>
    );
  }

  if (!cart || state.isEmpty) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10">
        <Link
          href={`/storefront/${slug}`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Continue shopping
        </Link>
        <CartMessage message={design.pages.cart.message} className="mb-6" />
        <div className="space-y-4 rounded-2xl border border-border/70 bg-card px-6 py-14 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[color:var(--sf-accent-soft,#f1f5f9)]">
            <ShoppingCart className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
          </span>
          <h2 className="text-2xl font-semibold">Your cart is empty</h2>
          <p className="text-sm text-muted-foreground">Everything you add shows up here.</p>
          <Link href={`/storefront/${slug}`} className={cn(buttonVariants(), 'bg-primary text-primary-foreground hover:opacity-90')}>
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-8 sm:py-10">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your cart</h1>
      <CartMessage message={design.pages.cart.message} />
      <div className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
        <CartLinesList state={state} />
      </div>
      {state.stockIssue && <CartStockAlert issue={state.stockIssue} />}
      <CartTotalBar state={state} slug={slug} stacked />
      <div className="text-center">
        <Link href={`/storefront/${slug}`} className="text-sm font-medium text-muted-foreground hover:text-foreground">
          Keep shopping
        </Link>
      </div>
    </div>
  );
}
