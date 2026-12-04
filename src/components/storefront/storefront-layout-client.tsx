'use client';

import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { storefrontApi } from '@/lib/api/storefront';
import { useCartStore } from '@/stores/cart.store';
import { useAuthStore } from '@/stores/auth.store';
import { useGuestCartStore } from '@/stores/guest-cart.store';
import { cartApi } from '@/lib/api/cart';
import { StorefrontProvider, readPreviewToken } from '@/components/storefront/storefront-context';
import StorefrontShell from '@/components/storefront/shell';
import { useHydrated } from '@/components/storefront/use-hydrated';
import { rememberStore } from '@/lib/auth-redirect';
import StoreUnavailable from '@/components/storefront/store-unavailable';

interface Props {
  slug: string;
  children: React.ReactNode;
}

/**
 * The storefront's client side: loads the store, keeps the shopper's cart in step and wraps every storefront page in
 * the themed shell. (The server-side `layout.tsx` around it only provides the page metadata.)
 */
export default function StorefrontLayoutClient({ slug, children }: Props) {
  const { setCarts } = useCartStore();
  const serverTotalItems = useCartStore((s) => s.getTotalItems());
  const guestTotalItems = useGuestCartStore((s) => s.getTotalItems());
  const { isAuthenticated } = useAuthStore();
  // Saved carts and the signed-in hint only exist in the browser, so the server and the first client render both show "none" and the real values appear right after hydration (no mismatch, no flicker).
  const hydrated = useHydrated();
  const totalItems = hydrated ? (isAuthenticated ? serverTotalItems : guestTotalItems) : 0;

  // Remember which store this shopper is in, so signing in can bring them back to it (not drop them on the marketplace).
  useEffect(() => rememberStore(slug), [slug]);

  // A private draft-preview link carries ?preview=<token>; it is read once and remembered for the session. The page is
  // first drawn with the published store (what the server sent), then switches to the draft once it's in the browser.
  const [storedPreviewToken] = useState(() => readPreviewToken(slug));
  const previewToken = hydrated ? storedPreviewToken : null;

  const { data: info, isLoading, isError } = useQuery({
    queryKey: ['storefront', slug, previewToken],
    queryFn: () => storefrontApi.getInfo(slug, previewToken),
    // While the draft loads, keep showing the published store rather than blanking the page.
    placeholderData: keepPreviousData,
    // A store that doesn't exist (or is closed) gets its own page below, not an error toast and an empty shell.
    retry: false,
    meta: { silentError: true },
  });

  useQuery({
    queryKey: ['carts'],
    queryFn: async () => {
      const data = await cartApi.getAll();
      setCarts(data);
      return data;
    },
    enabled: isAuthenticated,
  });

  if (isError && !info) {
    return <StoreUnavailable />;
  }

  return (
    <StorefrontProvider slug={slug} info={info} isLoading={isLoading}>
      <StorefrontShell totalItems={totalItems} isAuthenticated={hydrated && isAuthenticated}>
        {children}
      </StorefrontShell>
    </StorefrontProvider>
  );
}
