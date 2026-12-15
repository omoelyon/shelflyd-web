'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SfLink as Link } from './sf-link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn, getApiError } from '@/lib/utils';
import { storefrontApi } from '@/lib/api/storefront';
import { cartApi } from '@/lib/api/cart';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { toCartResponse, useGuestCartStore } from '@/stores/guest-cart.store';
import { cartStockIssue } from '@/lib/cart-stock';
import CartLines from '@/components/features/cart/cart-lines';
import { useChangePulse } from './use-change-pulse';
import type { CartProduct, CartResponse } from '@/types';

/**
 * One store's cart, for both the full cart page and the slide-in drawer: guest cart or server cart, the same
 * quantity/remove actions, the same checkout rules. Keeping it in one hook means the two can never drift apart.
 */
export function useStorefrontCart(slug: string, enabled = true) {
  const router = useRouter();
  const qc = useQueryClient();
  const { isAuthenticated } = useAuthStore();
  const setCarts = useCartStore((s) => s.setCarts);
  const removeGuestItem = useGuestCartStore((s) => s.removeItem);
  const decrementGuestItem = useGuestCartStore((s) => s.decrementItem);
  const setGuestItemQuantity = useGuestCartStore((s) => s.setItemQuantity);
  const addGuestItem = useGuestCartStore((s) => s.addItem);

  const { data: info } = useQuery({
    queryKey: ['storefront', slug, null],
    queryFn: () => storefrontApi.getInfo(slug),
    enabled,
  });

  const guestCart = useGuestCartStore((s) => (info ? s.getCart(info.id) : undefined));

  const { data: allCarts, isLoading } = useQuery({
    queryKey: ['carts'],
    queryFn: cartApi.getAll,
    enabled: enabled && isAuthenticated,
  });

  useEffect(() => {
    if (allCarts) setCarts(allCarts);
  }, [allCarts, setCarts]);

  // Filter cart for this specific business by businessId
  const serverCart = info && allCarts ? allCarts.find((c) => c.businessId === info.id) ?? null : null;
  const cart: CartResponse | null = isAuthenticated ? serverCart : guestCart ? toCartResponse(guestCart) : null;

  const removeProductMutation = useMutation({
    mutationFn: ({ productId, unitId }: { productId: number; unitId: number }) => cartApi.removeProduct(productId, unitId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['carts'] });
      toast.success('Item removed.');
    },
    onError: (error) => toast.error(getApiError(error, 'Failed to remove item.')),
  });

  // SHF-13: same delta-based stepper as the multi-business cart page.
  const incrementMutation = useMutation({
    mutationFn: (data: { productId: number; unitId: number }) => cartApi.add({ ...data, quantity: 1 }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['carts'] }),
    onError: (error) => toast.error(getApiError(error, 'Could not update quantity.')),
  });

  const decrementMutation = useMutation({
    mutationFn: (data: { productId: number; unitId: number }) => cartApi.remove({ ...data, quantity: 1 }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['carts'] }),
    onError: (error) => toast.error(getApiError(error, 'Could not update quantity.')),
  });

  // Typing an exact number sends only the difference: add the extra, or take the surplus off.
  const setQuantityMutation = useMutation({
    mutationFn: ({ product, quantity }: { product: CartProduct; quantity: number }) => {
      const delta = quantity - product.quantity;
      const line = { productId: product.productId, unitId: product.unitId };
      return delta > 0 ? cartApi.add({ ...line, quantity: delta }) : cartApi.remove({ ...line, quantity: -delta });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['carts'] }),
    onError: (error) => toast.error(getApiError(error, 'Could not update quantity.')),
  });

  const onSetQuantity = (product: CartProduct, quantity: number) => {
    if (quantity === product.quantity) return;
    if (isAuthenticated) {
      setQuantityMutation.mutate({ product, quantity });
    } else if (info) {
      setGuestItemQuantity(info.id, product.productId, product.unitId, quantity);
    }
  };

  const onRemove = (product: CartProduct) => {
    if (isAuthenticated) {
      removeProductMutation.mutate({ productId: product.productId, unitId: product.unitId });
    } else if (info) {
      removeGuestItem(info.id, product.productId, product.unitId);
      toast.success('Item removed.');
    }
  };

  const onIncrement = (product: CartProduct) => {
    if (isAuthenticated) {
      incrementMutation.mutate({ productId: product.productId, unitId: product.unitId });
    } else if (info) {
      addGuestItem(info.id, {
        productId: product.productId,
        unitId: product.unitId,
        quantity: 1,
        name: product.name,
        type: product.type,
        image: product.image,
        unit: product.unit,
        unitPrice: product.unitPrice,
        note: product.note,
      });
    }
  };

  const onDecrement = (product: CartProduct) => {
    if (isAuthenticated) {
      decrementMutation.mutate({ productId: product.productId, unitId: product.unitId });
    } else if (info) {
      decrementGuestItem(info.id, product.productId, product.unitId);
    }
  };

  /** Guests are sent to sign in and come back to the full cart; signed-in shoppers follow the Checkout link instead. */
  const onSignInToCheckout = () => {
    router.push(`/auth/login?from=${encodeURIComponent(`/storefront/${slug}/cart`)}`);
  };

  return {
    info,
    cart,
    isAuthenticated,
    /** True only while a signed-in shopper's server cart is loading. */
    isLoading: isAuthenticated && isLoading,
    isEmpty: !cart || cart.products.length === 0,
    stockIssue: cart ? cartStockIssue(cart) : null,
    onRemove,
    onSetQuantity,
    setQuantityPending: setQuantityMutation.isPending,
    onIncrement,
    onDecrement,
    onSignInToCheckout,
    incrementPending: incrementMutation.isPending,
    decrementPending: decrementMutation.isPending,
    removePending: removeProductMutation.isPending,
  };
}

export type StorefrontCartState = ReturnType<typeof useStorefrontCart>;

/** The cart's lines (sets, quantity steppers, stock notes) — exactly what the cart page has always shown. */
export function CartLinesList({ state }: { state: StorefrontCartState }) {
  if (!state.cart) return null;
  return (
    <CartLines
      cart={state.cart}
      businessName={state.info?.name}
      isAuthenticated={state.isAuthenticated}
      onIncrement={state.onIncrement}
      onDecrement={state.onDecrement}
      onRemove={state.onRemove}
      onSetQuantity={state.onSetQuantity}
      setQuantityPending={state.setQuantityPending}
      incrementPending={state.incrementPending}
      decrementPending={state.decrementPending}
      removePending={state.removePending}
    />
  );
}

/** Total on the left, Checkout (or Sign in to Checkout) on the right, with the stock-issue gate. */
export function CartTotalBar({
  state,
  slug,
  onNavigate,
  stacked = false,
}: {
  state: StorefrontCartState;
  slug: string;
  /** Called when a link is followed (the drawer closes itself). */
  onNavigate?: () => void;
  /** The cart page's summary: subtotal and total, then one wide checkout button. */
  stacked?: boolean;
}) {
  const { cart } = state;
  // The total gives a small bump each time it changes (never on first render), so a quantity change is felt.
  const totalPulses = useChangePulse(cart?.totalCost);
  if (!cart) return null;
  const primary = 'bg-primary text-primary-foreground hover:opacity-90';
  if (stacked) {
    const wide = 'h-12 w-full rounded-xl text-base bg-[color:var(--sf-accent,var(--primary))] text-[color:var(--sf-accent-fg,var(--primary-foreground))] hover:opacity-90';
    const count = cart.products?.reduce((n, p) => n + Number(p.quantity || 0), 0) ?? 0;
    return (
      <div className="space-y-4">
        <div className="space-y-3 rounded-2xl border border-border/70 bg-card p-5 sm:p-6">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Subtotal ({count} item{count === 1 ? '' : 's'})</span>
            <span className="tabular-nums">₦{cart.totalCost.toLocaleString()}</span>
          </div>
          <div className="flex items-baseline justify-between border-t border-border/70 pt-3">
            <span className="font-semibold">Total</span>
            <span key={totalPulses} className={cn('text-2xl font-bold tabular-nums', totalPulses > 0 && 'sf-bump')}>
              ₦{cart.totalCost.toLocaleString()}
            </span>
          </div>
        </div>
        {state.isAuthenticated ? (
          state.stockIssue ? (
            <Button disabled className={wide}>Checkout</Button>
          ) : (
            <Link href={`/storefront/${slug}/checkout?cartId=${cart.cartId}`} onClick={onNavigate} className={cn(buttonVariants(), wide)}>
              Checkout
            </Link>
          )
        ) : (
          <Button onClick={() => { onNavigate?.(); state.onSignInToCheckout(); }} className={wide}>
            Sign in to check out
          </Button>
        )}
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm text-muted-foreground">Total</p>
        <p key={totalPulses} className={cn('text-xl font-bold tabular-nums text-primary', totalPulses > 0 && 'sf-bump')}>
          ₦{cart.totalCost.toLocaleString()}
        </p>
      </div>
      {state.isAuthenticated ? (
        state.stockIssue ? (
          <Button disabled className={primary}>
            Checkout
          </Button>
        ) : (
          <Link
            href={`/storefront/${slug}/checkout?cartId=${cart.cartId}`}
            onClick={onNavigate}
            className={cn(buttonVariants(), primary)}
          >
            Checkout
          </Link>
        )
      ) : (
        <Button
          onClick={() => {
            onNavigate?.();
            state.onSignInToCheckout();
          }}
          className={primary}
        >
          Sign in to Checkout
        </Button>
      )}
    </div>
  );
}

export function CartStockAlert({ issue }: { issue: string | null }) {
  if (!issue) return null;
  return (
    <p role="alert" className="text-xs font-medium text-destructive">
      {issue}
    </p>
  );
}

/** The seller's short note at the top of the cart (e.g. "Delivery takes 1–2 days"); nothing when empty. */
export function CartMessage({ message, className }: { message: string; className?: string }) {
  const text = message.trim();
  if (!text) return null;
  return (
    <p className={cn('rounded-lg bg-primary/10 px-3 py-2 text-sm text-foreground', className)} role="note">
      {text}
    </p>
  );
}
