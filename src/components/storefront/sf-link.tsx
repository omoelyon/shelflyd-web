'use client';

import Link from 'next/link';
import { useCallback, type ComponentProps } from 'react';
import { localStorePath } from '@/lib/storefront/url';
import { useStorefront } from './storefront-context';
import { useHydrated } from './use-hydrated';

/**
 * Turns /storefront/<slug>/… links into the short form (/cart) once the page is running on the store's own address,
 * so clicks and prefetches skip the redirect. The server's HTML (and the first render) keeps the long form, which
 * works everywhere, so the server and browser agree.
 */
export function useStoreHref(): (href: string) => string {
  const { slug } = useStorefront();
  const hydrated = useHydrated();
  return useCallback((href: string) => (hydrated ? localStorePath(slug, href) : href), [hydrated, slug]);
}

/** A storefront link: short form on the store's own address, and does nothing in the editor's preview. */
export function SfLink({ onClick, href, ...rest }: ComponentProps<typeof Link>) {
  const { preview } = useStorefront();
  const storeHref = useStoreHref();
  return (
    <Link
      {...rest}
      href={typeof href === 'string' ? storeHref(href) : href}
      onClick={(e) => {
        if (preview) e.preventDefault();
        onClick?.(e);
      }}
    />
  );
}
