'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { CSSProperties } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Check, Package, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { cartApi } from '@/lib/api/cart';
import { defaultUnit, formatMoney, headlinePrice } from '@/lib/money';
import { PRODUCT_TILE_SIZES, canOptimizeImage } from '@/lib/image';
import { cn, getApiError } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useGuestCartStore } from '@/stores/guest-cart.store';
import type { Product } from '@/types';
import { useCartDrawer } from './cart-drawer-store';
import { SfLink } from './sf-link';
import { useStorefront } from './storefront-context';
import { localStorePath } from '@/lib/storefront/url';

const NEW_FOR_DAYS = 14;

/**
 * The "shelf" product look: a simple card with the photo on a soft tile, its size, the price and a round "+" that
 * adds one straight to the cart. Products sold in several units (or not buyable now) open their page instead.
 * Colours come from the store's own theme.
 */
export default function ProductTileShelf({ product, className, style }: { product: Product; className?: string; style?: CSSProperties }) {
  const { slug, info, design, preview } = useStorefront();
  const router = useRouter();
  const qc = useQueryClient();
  const { isAuthenticated } = useAuthStore();
  const updateCart = useCartStore((s) => s.updateCart);
  const addGuestItem = useGuestCartStore((s) => s.addItem);
  const [imageFailed, setImageFailed] = useState(false);
  const [added, setAdded] = useState(false);

  const href = `/storefront/${slug}/products/${product.id}`;
  const unit = defaultUnit(product.prices);
  const soldOut = product.status === 'OUT_OF_STOCK';
  const buyable = !soldOut && product.status !== 'COMING_SOON' && !!unit;
  const oneUnit = (product.prices?.length ?? 0) === 1;
  // "New" for two weeks after a product is listed (worked out once, when the tile mounts).
  const [isNew] = useState(() => !!product.createdAt && Date.now() - new Date(product.createdAt).getTime() < NEW_FOR_DAYS * 86_400_000);

  const done = () => {
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
    toast.success(`${product.name} added`, { action: { label: 'View cart', onClick: () => router.push(localStorePath(slug, `/storefront/${slug}/cart`)) } });
    if (design.pages.cart.style === 'drawer') useCartDrawer.getState().setOpen(true);
  };

  const add = useMutation({
    mutationFn: () => cartApi.add({ productId: product.id, unitId: unit!.unit, quantity: 1 }),
    onSuccess: (cart) => {
      updateCart(cart);
      qc.invalidateQueries({ queryKey: ['carts'] });
      done();
    },
    onError: (e) => toast.error(getApiError(e, 'Could not add to cart.')),
  });

  const quickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (preview) return;
    if (!oneUnit || !buyable || !unit) {
      router.push(localStorePath(slug, href));   // several sizes or units: the shopper chooses on the product page
      return;
    }
    if (isAuthenticated) {
      add.mutate();
      return;
    }
    if (!info) return;
    addGuestItem(info.id, {
      productId: product.id,
      unitId: unit.unit,
      quantity: 1,
      name: product.name,
      type: product.type,
      image: product.image,
      unit: unit.unitName,
      unitPrice: unit.price,
    });
    done();
  };

  return (
    <SfLink href={href} className={cn('group block h-full', className)} style={style}>
      <div className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-2.5 transition-[box-shadow,border-color] duration-300 hover:border-border hover:shadow-[0_10px_30px_-18px_rgba(30,25,15,0.35)] sm:p-3">
        <div className="relative aspect-square overflow-hidden rounded-xl bg-[color:var(--sf-accent-soft,#f1f5f9)]">
          {product.image && !imageFailed ? (
            <Image
              src={product.image}
              alt={product.name}
              fill
              sizes={PRODUCT_TILE_SIZES}
              unoptimized={!canOptimizeImage(product.image)}
              onError={() => setImageFailed(true)}
              className={cn(
                'sf-img-in object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]',
                soldOut && 'opacity-50 grayscale',
              )}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/40">
              <Package className="h-7 w-7" aria-hidden="true" />
            </div>
          )}
          {(isNew || soldOut || product.status === 'COMING_SOON') && (
            <span
              className={cn(
                'absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                soldOut ? 'bg-background/90 text-muted-foreground' : 'bg-[color:var(--sf-accent,var(--primary))] text-[color:var(--sf-accent-fg,var(--primary-foreground))]',
              )}
            >
              {soldOut ? 'Sold out' : product.status === 'COMING_SOON' ? 'Soon' : 'New'}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col px-1 pb-0.5 pt-3">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{product.name}</h3>
          {unit?.unitName && <p className="mt-0.5 text-xs text-muted-foreground">{unit.unitName}</p>}
          <div className="mt-auto flex items-end justify-between gap-2 pt-3">
            <p className="text-base font-bold tabular-nums">
              {oneUnit && unit ? formatMoney(unit.price) : (headlinePrice(product.prices) ?? '—')}
            </p>
            {!soldOut && (
              <button
                type="button"
                onClick={quickAdd}
                disabled={add.isPending}
                aria-label={oneUnit ? `Add ${product.name} to cart` : `Choose options for ${product.name}`}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--sf-accent,var(--primary))] text-[color:var(--sf-accent-fg,var(--primary-foreground))] transition-transform duration-200 hover:scale-105 active:scale-95 disabled:opacity-60"
              >
                {added ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              </button>
            )}
          </div>
        </div>
      </div>
    </SfLink>
  );
}
